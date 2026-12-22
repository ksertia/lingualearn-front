import { useSessionStore } from '~/stores/sessionStore'
import type { FetchOptions } from 'ofetch'
import { isRecord } from '~/types/api'

export class ApiCore {
  protected api: ReturnType<typeof $fetch.create>;
  private discoverBase: string | null = null;
  private discoverFallbackBase: string | null = null;

  private accessToken: string | null = null;

  constructor() {
    const config = useRuntimeConfig();
    const apiBase = (config.public.apiBase || "").replace(/\/+$/, "");
    const discoverBase = (config.public.discoverApiBase || apiBase).replace(/\/+$/, "");

    this.api = $fetch.create({
      baseURL: apiBase,
      onRequest: ({ options }) => {
        const token = this.accessToken || useCookie("token").value;

        if (!options.headers) {
          options.headers = new Headers();
        }

        if (token) {
          (options.headers as Headers).set(
              "Authorization",
              `Bearer ${token}`,
          );
        }
      },
      onResponseError: ({ response, request }) => {
        if (!process.client) return;

        const status = response?.status;
        // 403 = accès refusé/autorisations insuffisantes, pas forcément session expirée.
        if (status !== 401) return;

        // Endpoints background — un 401 ne doit pas expirer la session
        const url = String(request ?? "");
        if (url.includes("/notifications") || url.includes("/messages-ws")) return;

        const token = this.accessToken || useCookie("token").value;
        if (!token) return;

        const sessionStore = useSessionStore();
        sessionStore.showSessionExpired();
      },
    });

    if (discoverBase) {
      this.discoverBase = discoverBase;
    }

    if (!config.public.discoverApiBase && apiBase.endsWith("/api")) {
      this.discoverFallbackBase = apiBase.slice(0, -4);
    }
  }

  setAccessToken(token: string | null) {
    this.accessToken = token;
  }

  protected async discoverRequest<T>(path: string, options: FetchOptions = {}): Promise<T> {
    const baseURL = this.discoverBase || undefined;
    try {
      return await this.api(path, { ...options, baseURL });
    } catch (err: unknown) {
      const status = isRecord(err) ? err.statusCode ?? err.status : undefined;
      if (status === 404 && this.discoverFallbackBase) {
        return await this.api(path, { ...options, baseURL: this.discoverFallbackBase });
      }
      throw err;
    }
  }
}
