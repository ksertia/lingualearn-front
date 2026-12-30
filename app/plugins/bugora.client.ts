export default defineNuxtPlugin(() => {
  useHead({
    script: [
      {
        src: "https://widget.bugora.fr/bugora-widget-loader.js",
        "data-bugora-key": "bh_fpz3gsHwjdujEr1FzaFKyCUKmEjlBCS6B1fTOqpLedw",
        "data-bugora-environment": "recette",
        "data-bugora-portal-base": "https://suivi.bugora.fr/",
      },
    ],
  });
});
