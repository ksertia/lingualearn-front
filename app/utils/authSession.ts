// utils/authSession.ts

// À aligner sur la durée de vie du refresh token côté backend
export const AUTH_MAX_AGE = 60 * 60 * 24 * 7;

export function readCookie(name: 'token' | 'refreshToken'): string | null {
  if (import.meta.server) return useCookie<string | null>(name).value ?? null;

  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name: string, value: string | null) {
  if (!import.meta.client) return;

  const maxAge = value ? AUTH_MAX_AGE : 0;
  document.cookie = `${name}=${encodeURIComponent(value ?? '')}; max-age=${maxAge}; path=/; SameSite=Lax`;
}

export function saveTokens(accessToken: string, refreshToken?: string) {
  writeCookie('token', accessToken);
  if (refreshToken) writeCookie('refreshToken', refreshToken);
}

export function clearTokens() {
  writeCookie('token', null);
  writeCookie('refreshToken', null);
}

let refreshing: Promise<boolean> | null = null;

/**
 * true  : on peut rejouer la requête
 * false : refresh token absent ou refusé, il faut se reconnecter
 * erreur levée : réseau ou serveur en panne (on ne déconnecte pas)
 */
export function refreshTokens(baseURL: string): Promise<boolean> {
  // Un seul refresh à la fois, même si 10 requêtes reçoivent un 401 ensemble
  if (!refreshing) {
    refreshing = doRefresh(baseURL).finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

async function doRefresh(baseURL: string): Promise<boolean> {
  const refreshToken = readCookie('refreshToken');
  if (!refreshToken) return false;

  try {
    // $fetch direct : pas d'intercepteur, donc pas de boucle sur un 401
    const res = await $fetch<any>('/v1/auth/refresh-token', {
      baseURL,
      method: 'POST',
      body: { refreshToken },
    });

    // Format de réponse à vérifier dans le Swagger
    const tokens = res?.data?.tokens ?? res?.data ?? res;
    if (!tokens?.accessToken) return false;

    saveTokens(tokens.accessToken, tokens.refreshToken);
    return true;
  } catch (err: any) {
    const status = err?.statusCode ?? err?.status;
    if ([400, 401, 403].includes(status)) {
      // Un autre onglet a peut-être déjà renouvelé le refresh token
      const current = readCookie('refreshToken');
      return !!current && current !== refreshToken;
    }
    throw err;
  }
}
