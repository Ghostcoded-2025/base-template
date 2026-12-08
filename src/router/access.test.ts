import { describe, expect, it } from 'vitest'

import {
  type AccessDecision,
  type AccessLevel,
  type ViewerSource,
  decideAccess,
  isPrerendered,
} from './access'

interface FakeViewer extends ViewerSource {
  calls: string[]
}

function viewer(opts: {
  signedIn: boolean | Error
  roles?: string[] | Error
}): FakeViewer {
  const calls: string[] = []
  return {
    calls,
    isSignedIn() {
      calls.push('isSignedIn')
      return opts.signedIn instanceof Error
        ? Promise.reject(opts.signedIn)
        : Promise.resolve(opts.signedIn)
    },
    roleNames() {
      calls.push('roleNames')
      return opts.roles instanceof Error
        ? Promise.reject(opts.roles)
        : Promise.resolve(opts.roles ?? [])
    },
  }
}

const viewers = {
  'signed out': () => viewer({ signedIn: false }),
  'signed in': () => viewer({ signedIn: true, roles: [] }),
  Admin: () => viewer({ signedIn: true, roles: ['admin'] }),
  'Super admin': () => viewer({ signedIn: true, roles: ['super_admin'] }),
}

const allow: AccessDecision = { kind: 'allow' }
const toLogin: AccessDecision = { kind: 'redirect', to: '/login' }
const toDashboard: AccessDecision = { kind: 'redirect', to: '/dashboard' }
const replaceToDashboard: AccessDecision = {
  kind: 'redirect',
  to: '/dashboard',
  replace: true,
}

// Decision table from issue #1: rows are Access levels, columns are viewers.
const table: Record<
  AccessLevel,
  Record<keyof typeof viewers, AccessDecision>
> = {
  public: {
    'signed out': allow,
    'signed in': allow,
    Admin: allow,
    'Super admin': allow,
  },
  guest: {
    'signed out': allow,
    'signed in': replaceToDashboard,
    Admin: replaceToDashboard,
    'Super admin': replaceToDashboard,
  },
  'signed-in': {
    'signed out': toLogin,
    'signed in': allow,
    Admin: allow,
    'Super admin': allow,
  },
  admin: {
    'signed out': toLogin,
    'signed in': toDashboard,
    Admin: allow,
    'Super admin': allow,
  },
  'super-admin': {
    'signed out': toLogin,
    'signed in': toDashboard,
    Admin: toDashboard,
    'Super admin': allow,
  },
}

describe('decideAccess', () => {
  for (const [level, row] of Object.entries(table)) {
    for (const [who, expected] of Object.entries(row)) {
      it(`${level} route, ${who} viewer`, async () => {
        const v = viewers[who as keyof typeof viewers]()
        expect(await decideAccess(level as AccessLevel, v)).toEqual(expected)
      })
    }
  }
})

describe('decideAccess reads the viewer lazily', () => {
  it('public never calls the viewer', async () => {
    const v = viewers['signed in']()
    await decideAccess('public', v)
    expect(v.calls).toEqual([])
  })

  it('signed-in never reads roles', async () => {
    const v = viewers['signed in']()
    await decideAccess('signed-in', v)
    expect(v.calls).toEqual(['isSignedIn'])
  })

  it('guest never reads roles', async () => {
    const v = viewers.Admin()
    await decideAccess('guest', v)
    expect(v.calls).toEqual(['isSignedIn'])
  })
})

describe('decideAccess when the viewer cannot be read', () => {
  it('treats a failed sign-in check as signed out', async () => {
    const v = viewer({ signedIn: new Error('network') })
    expect(await decideAccess('signed-in', v)).toEqual(toLogin)
    expect(await decideAccess('guest', v)).toEqual(allow)
  })

  it('treats a failed role read as no roles', async () => {
    const v = viewer({ signedIn: true, roles: new Error('rls') })
    expect(await decideAccess('admin', v)).toEqual(toDashboard)
    expect(await decideAccess('super-admin', v)).toEqual(toDashboard)
  })
})

describe('isPrerendered', () => {
  it('includes public routes', () => {
    expect(isPrerendered({ path: '/', meta: { access: 'public' } })).toBe(true)
  })

  it('includes guest routes', () => {
    expect(isPrerendered({ path: '/login', meta: { access: 'guest' } })).toBe(
      true,
    )
  })

  it('excludes signed-in routes', () => {
    expect(
      isPrerendered({ path: '/dashboard', meta: { access: 'signed-in' } }),
    ).toBe(false)
  })

  it('excludes routes with a dynamic segment', () => {
    expect(
      isPrerendered({ path: '/blog/:slug', meta: { access: 'public' } }),
    ).toBe(false)
  })

  it('excludes routes without an access level', () => {
    expect(isPrerendered({ path: '/about' })).toBe(false)
  })
})
