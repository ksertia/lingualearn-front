import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { useApiService } from '~/services/api';
import type { LoginCredentials, User } from '~/types/auth';

interface AuthRequestError {
  statusCode?: number
  status?: number
  data?: { message?: string }
  message?: string
}


export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null);
  const apiService = useApiService();
  const token = useCookie<string | null>('token', { maxAge: 60 * 60 * 24 * 2 });
  const isLoading = ref(false);
  const error = ref<string | null>(null);
  const isAuthenticated = computed(() => !!token.value);

  function setUser(newUser: User) {
    user.value = newUser;
  }

  function setToken(newToken: string) {
    token.value = newToken;
    // Forcer un cookie persistant côté navigateur (maxAge = 2 jours)
    if (import.meta.client) {
      document.cookie = `token=${encodeURIComponent(newToken)}; max-age=${60 * 60 * 24 * 2}; path=/; SameSite=Lax`;
    }
  }

  function clearAuth() {
    const cookie = useCookie<string | null>('token', { maxAge: 60 * 60 * 24 * 2 })
    cookie.value = null
    user.value = null
    token.value = null
    apiService.setAccessToken(null);
  }


  const userProfile = computed(() => {
    return user.value?.profile;
  })

  const fullname = computed(() => {
    if (!user.value) return 'Invité';

    const firstName = user.value.profile?.firstName || user.value.firstName;
    const lastName = user.value.profile?.lastName || user.value.lastName;

    if (firstName || lastName) {
      return `${firstName || ''} ${lastName || ''}`.trim();
    }

    return user.value.username || 'Utilisateur';
  })

  const dashboardRoute = computed(() => {

    if (!user.value) {
      console.log(' user.value est null/undefined');
      return '/';
    }

    switch (user.value.accountType) {
      case 'admin':
        return '/admin/dashboard';
      case 'plateform_manager':
        return '/gestionnaire/dashboard';
      case 'teacher':
        return '/module-formateur';
      case 'learner':
      case 'sub_account_learner':
        return '/apprenant/dashboard';
      default:
        return '/';
    }
  })

  async function login(credentials: LoginCredentials, remember = false) {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await apiService.login(credentials);
      if (response.success && response.data && dashboardRoute) {
        setToken(response.data.tokens.accessToken);
        apiService.setAccessToken(response.data.tokens.accessToken);

        const userResp = await apiService.getMe();
        setUser(userResp.data.user);
        return true;
      } else {
        error.value = response.message || 'Connexion echouée';
        return false;
      }
    } catch (err) {
      const e = err as AuthRequestError;

      const status = e.statusCode ?? e.status;
      switch (status) {
        case 401:
          error.value = 'Email ou mot de passe incorrect';
          break;
        case 500:
          error.value = 'Erreur du serveur, réessayez plus tard';
          break;
        case 422:
          error.value = 'Certains champs du formulaire sont invalides';
          break;
        default:
          error.value = status ? 'Une erreur inconnue est survenue' : "La connexion est coupée ou impossible";
          break;
      }
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  function logout() {
    clearAuth();
    navigateTo('/connexion');
  }

  async function initAuth() {
    if (user.value) return

    const cookieToken = useCookie<string | null>('token').value
    if (!cookieToken) return

    if (!token.value) {
      token.value = cookieToken
    }
    apiService.setAccessToken(cookieToken)

    try {
      const response = await apiService.getMe()
      setUser(response.data.user)
    } catch (err) {
      const e = err as AuthRequestError
      const status = e.statusCode ?? e.status
      if (status === 401 || status === 403) {
        clearAuth()
      }
    }
  }

  return {
    user,
    initAuth,
    userProfile,
    fullname,
    token,
    isLoading,
    error,
    isAuthenticated,
    login,
    logout,
    dashboardRoute
  };

});
