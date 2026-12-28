import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { useApiService } from '~/services/api';
import { AUTH_MAX_AGE, readCookie, saveTokens, clearTokens } from '~/utils/authSession';
import type { LoginCredentials, User } from '~/types/auth';


export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null);
  const apiService = useApiService();
  const token = useCookie<string | null>('token', { maxAge: AUTH_MAX_AGE });
  const isLoading = ref(false);
  const error = ref<string | null>(null);
  const isAuthenticated = computed(() => !!token.value);

  function setUser(newUser: User) {
    user.value = newUser;
  }

  function setTokens(accessToken: string, refreshToken: string) {
    token.value = accessToken;
    saveTokens(accessToken, refreshToken);
  }

  function clearAuth() {
    clearTokens();
    token.value = null;
    user.value = null;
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
      if (response.success && response.data) {
        const { accessToken, refreshToken } = response.data.tokens;
        setTokens(accessToken, refreshToken);

        const userResp = await apiService.getMe();
        setUser(userResp.data.user);
        return true;
      } else {
        error.value = response.message || 'Connexion echouée';
        return false;
      }
    } catch (err) {
      const e = err as FetchError;

      const status = e.statusCode;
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
    if (!readCookie('token') && !readCookie('refreshToken')) return

    try {
      const response = await apiService.getMe()
      setUser(response.data.user)
      // Le token a pu être renouvelé pendant l'appel
      token.value = readCookie('token')
    } catch (err) {
      const e = err as FetchError
      const status = e.statusCode
      // Côté serveur on ne peut pas rafraîchir : ne pas déconnecter
      if (import.meta.client && (status === 401 || status === 403)) {
        clearAuth()
      }
    }
  }

  return {
    user,
    setUser,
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
