# Erreur : Mixed Content sur la page de connexion

```
Dxv4D7Vy.js:4 Mixed Content: The page at 'https://tibi.sahelys.com/connexion' was loaded over HTTPS, but requested an insecure resource 'http://213.32.120.11:4001/api/v1/auth/login'. This request has been blocked; the content must be served over HTTPS.
(anonymes) @ Dxv4D7Vy.js:4
o @ Dxv4D7Vy.js:4
await in o
i @ Dxv4D7Vy.js:4
login @ Dxv4D7Vy.js:4
d @ Dxv4D7Vy.js:4
O @ Dxv4D7Vy.js:4
k @ BIrR6BJz.js:1
(anonymes) @ Dxv4D7Vy.js:4
Er @ Dxv4D7Vy.js:2
at @ Dxv4D7Vy.js:2
n @ Dxv4D7Vy.js:4
[Violation] 'visibilitychange' handler a pris < N > ms (x5)
```

## Cause

Le front est servi en HTTPS (`https://tibi.sahelys.com`) mais appelle l'API en HTTP (`http://213.32.120.11:4001/api/v1`). Le navigateur bloque la requête.

## Piste de correction

- Exposer l'API en HTTPS (reverse proxy + certificat, ex. `https://api.sahelys.com/api/v1`) et mettre cette URL dans la variable d'environnement de l'URL de l'API au build.
- Les messages `[Violation] visibilitychange` sont de simples avertissements de performance, sans rapport avec le blocage.
