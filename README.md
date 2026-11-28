# AppCenar
proyecto final leo

## Aprobación requerida del revisor

El workflow `Reviewer by author gate` publica el estado `reviewer-by-author-gate`. Configúrelo como requerido en la regla actual de protección de ramas, sin cambiar los demás ajustes.

- Los PR creados por `WaldinCR` requieren aprobación de `walcito`.
- Los PR creados por `danielmedinabatistas01` o `FranklinJoseBaez` requieren aprobación de `WaldinCR`.
- El check falla para cualquier otro autor. La última revisión enviada por el revisor autorizado debe ser una aprobación del commit actual del PR; las aprobaciones descartadas, reemplazadas o desactualizadas no cuentan.

El workflow usa `pull_request_target` para evaluar el workflow confiable de la rama base. Solo consulta metadatos de PR y revisiones: no descarga ni ejecuta código del PR y su token solo tiene permiso `pull-requests: read`.
