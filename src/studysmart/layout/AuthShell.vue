<script setup lang="ts">
/**
 * Split-screen shell for administrator sign-in, after the consultancy admin's AdminAuthShell.
 * Left: brand panel. Right: the form.
 */
const year = new Date().getFullYear()
</script>

<template>
  <main class="sa-shell">
    <section class="sa-shell__brand" aria-label="StudySmart administration">
      <div class="sa-shell__shade" />
      <div class="sa-shell__brand-content">
        <header class="sa-shell__logo-row">
          <span class="sa-shell__logo-frame">
            <img src="/studysmart-logo.svg" alt="StudySmart logo" class="sa-shell__logo">
          </span>
          <span>
            <strong>StudySmart</strong>
            <small>Administration</small>
          </span>
        </header>

        <div class="sa-shell__copy">
          <p class="sa-shell__eyebrow">Admin workspace</p>
          <h1>Run the catalogue, the planner and the people behind them.</h1>
          <p>Curate subjects and questions, manage staff roles, and check the evaluation results.</p>
        </div>

        <footer class="sa-shell__brand-footer">
          <span>Authorised staff only</span>
          <span>&copy; {{ year }} StudySmart</span>
        </footer>
      </div>
    </section>

    <section class="sa-shell__workspace">
      <header class="sa-shell__mobile-brand">
        <img src="/studysmart-logo.svg" alt="StudySmart logo">
      </header>
      <div class="sa-shell__form-wrap">
        <slot />
      </div>
      <footer class="sa-shell__workspace-footer">
        <span>Secure administrator access</span>
        <span>&copy; {{ year }} StudySmart</span>
      </footer>
    </section>
  </main>
</template>

<style scoped>
.sa-shell {
  display: grid;
  grid-template-columns: minmax(360px, 42%) minmax(0, 1fr);
  min-height: 100dvh;
  background: #fff;
  color: #16202a;
}

.sa-shell__brand {
  position: relative;
  min-height: 100dvh;
  overflow: auto;
  background: #123f49;
  color: #fff;
}

.sa-shell__shade {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(50rem 26rem at 10% -10%, rgb(131 214 200 / 18%), transparent 60%),
    linear-gradient(160deg, #123f49 0%, #0a2c35 100%);
}

.sa-shell__brand-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: clamp(32px, 5vw, 72px);
}

.sa-shell__logo-row {
  display: flex;
  align-items: center;
  gap: 14px;
}

.sa-shell__logo-row strong {
  display: block;
  font-size: 17px;
  font-weight: 700;
}

.sa-shell__logo-row small {
  display: block;
  font-size: 11px;
  color: rgb(255 255 255 / 68%);
}

.sa-shell__logo-frame {
  display: inline-flex;
  padding: 10px 14px;
  border-radius: 10px;
  background: #fff;
}

.sa-shell__logo {
  display: block;
  height: 38px;
  width: auto;
}

.sa-shell__copy {
  max-width: 560px;
  padding: 80px 0;
}

.sa-shell__eyebrow {
  margin-bottom: 14px;
  color: #83d6c8;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.sa-shell__copy h1 {
  max-width: 520px;
  color: #fff;
  font-size: 44px;
  font-weight: 650;
  line-height: 1.12;
}

.sa-shell__copy p:last-child {
  max-width: 460px;
  margin-top: 18px;
  color: rgb(255 255 255 / 72%);
  font-size: 16px;
}

.sa-shell__brand-footer,
.sa-shell__workspace-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  font-size: 12px;
}

.sa-shell__brand-footer {
  margin-top: auto;
  color: rgb(255 255 255 / 58%);
}

.sa-shell__workspace {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 32px clamp(28px, 6vw, 92px) 24px;
  background: #fff;
}

.sa-shell__mobile-brand {
  display: none;
  margin-bottom: 28px;
}

.sa-shell__mobile-brand img {
  height: 36px;
}

.sa-shell__form-wrap {
  width: 100%;
  max-width: 460px;
  margin: auto;
  padding: 24px 0;
}

.sa-shell__workspace-footer {
  justify-content: space-between;
  color: #788491;
}

:deep(.v-field) {
  border-radius: 0.75rem;
}

@media (max-width: 900px) {
  .sa-shell {
    grid-template-columns: 1fr;
  }

  .sa-shell__brand {
    display: none;
  }

  .sa-shell__workspace {
    padding: 24px clamp(20px, 7vw, 56px);
  }

  .sa-shell__mobile-brand {
    display: block;
  }
}
</style>

<style>
/* Heading styles for the form slot; unscoped so they reach the page content. */
.sa-admin-eyebrow {
  margin-bottom: 0.5rem;
  color: #0d4961;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.sa-admin-heading h2 {
  margin: 0 0 0.4rem;
  color: #16202a;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.sa-admin-heading p {
  margin: 0 0 1.75rem;
  color: #5b6878;
}
</style>
