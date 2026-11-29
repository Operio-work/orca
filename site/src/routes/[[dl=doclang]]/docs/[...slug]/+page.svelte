<script>
  import Nav from '#lib/components/Nav.svelte';
  import Footer from '#lib/components/Footer.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { chrome, ui } from '#lib/docs.js';
  import { SITE } from '#lib/site.js';
  let { data } = $props();

  const t = $derived(chrome(data.lang));
  const words = $derived(ui(data.lang));
  const current = $derived(data.alternates.find((a) => a.code === data.lang));
  const here = $derived(SITE + current?.href);

  /** Phone: the side menu is a closed disclosure that closes again on navigation. */
  let open = $state(false);
  $effect(() => { void data.slug; open = false; });
</script>

<svelte:head>
  <title>{data.meta.title} · {words.docs} · ORCA</title>
  <meta name="description" content={data.meta.description} />
  <link rel="canonical" href={here} />
  {#each data.alternates as a (a.code)}
    <link rel="alternate" hreflang={a.tag} href={SITE + a.href} />
  {/each}
  <link rel="alternate" hreflang="x-default" href={SITE + data.alternates[0].href} />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="{data.meta.title} · ORCA" />
  <meta property="og:description" content={data.meta.description} />
  <meta property="og:url" content={here} />
  <meta property="og:image" content="{SITE}/{data.lang === 'es' ? 'og-es.png' : 'og.png'}" />
</svelte:head>

<Nav lang={data.lang} {t} langLinks={data.alternates} />
<main id="main" tabindex="-1" class="container docs">
  <aside class="side">
    <button type="button" class="side-toggle" aria-expanded={open} aria-controls="docs-menu" onclick={() => (open = !open)}>
      <Icon name={open ? 'x' : 'menu'} size={16} />{words.menu}
    </button>
    <nav id="docs-menu" class="side-menu" class:open aria-label={words.docs}>
      <p class="langs" aria-label={words.language}>
        {#each data.alternates as a (a.code)}
          <a href={a.href} hreflang={a.tag} lang={a.tag} aria-current={a.code === data.lang ? 'true' : undefined}>{a.name}</a>
        {/each}
      </p>
      {#each data.sections as s (s.id)}
        <h2 class="label">{s.label}</h2>
        <ul>
          {#each s.pages as p (p.slug)}
            <li><a href={p.href} aria-current={p.slug === data.slug ? 'page' : undefined}>{p.label}</a></li>
          {/each}
        </ul>
      {/each}
    </nav>
  </aside>

  <article class="page">
    <h1>{data.meta.title}</h1>
    <p class="lede">{data.meta.description}</p>
    {#if data.toc.length > 2}
      <nav class="toc" aria-label={words.onPage}>
        <h2 class="label">{words.onPage}</h2>
        <ul>
          {#each data.toc as h (h.id)}<li><a href="#{h.id}">{@html h.text}</a></li>{/each}
        </ul>
      </nav>
    {/if}
    <!-- Built from the repository's own Markdown, with raw HTML escaped. -->
    <div class="prose">{@html data.html}</div>
    <nav class="pager">
      {#if data.prev}<a class="prev" href={data.prev.href}><span>{words.prev}</span>{data.prev.label}</a>{/if}
      {#if data.next}<a class="next" href={data.next.href}><span>{words.next}</span>{data.next.label}</a>{/if}
    </nav>
  </article>
</main>
<Footer lang={data.lang} {t} />

<style>
  main:focus { outline: none; }
  .docs { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 56px; padding-top: 32px; padding-bottom: 72px; }
  .side-menu { position: sticky; top: calc(var(--nav-h) + 20px); max-height: calc(100vh - var(--nav-h) - 40px); overflow-y: auto; padding-right: 4px; }
  .side-toggle { display: none; }
  .side-menu h2 { margin: 22px 0 6px; font-size: var(--text-xs); }
  .side-menu ul { list-style: none; }
  .side-menu li a { display: block; padding: 7px 10px; border-radius: var(--radius-sm); color: var(--text-secondary); text-decoration: none; font-size: 0.92rem; line-height: 1.35; }
  .side-menu li a:hover { background: var(--nav-hover-bg); color: var(--text-primary); }
  .side-menu li a[aria-current='page'] { background: var(--tint-orange); color: var(--text-primary); font-weight: 600; }
  .langs { display: flex; flex-wrap: wrap; gap: 4px; }
  .langs a { padding: 4px 9px; border: 1px solid var(--color-border); border-radius: 999px; font-size: var(--text-xs); color: var(--text-secondary); text-decoration: none; }
  .langs a[aria-current='true'] { border-color: var(--color-orange-dim); color: var(--text-primary); font-weight: 700; background: var(--tint-orange); }

  .page { max-width: 46rem; }
  h1 { font-size: var(--text-2xl); line-height: var(--leading-tight); }
  .lede { margin-top: 12px; font-size: var(--text-lg); color: var(--text-secondary); }
  .toc { margin-top: 24px; padding: 14px 18px; border: 1px solid var(--color-border); border-radius: var(--radius-lg); background: var(--color-surface); }
  .toc h2 { font-size: var(--text-xs); margin-bottom: 6px; }
  .toc ul { list-style: none; }
  .toc a { display: inline-block; padding: 3px 0; font-size: 0.92rem; color: var(--text-secondary); }

  .prose { margin-top: 8px; font-size: 1rem; line-height: 1.7; overflow-wrap: break-word; }
  .prose :global(h2) { font-size: var(--text-xl); line-height: var(--leading-tight); margin: 40px 0 12px; scroll-margin-top: calc(var(--nav-h) + 16px); }
  .prose :global(h3) { font-size: var(--text-lg); margin: 26px 0 8px; scroll-margin-top: calc(var(--nav-h) + 16px); }
  .prose :global(p), .prose :global(ul), .prose :global(ol), .prose :global(pre), .prose :global(.table-wrap) { margin: 12px 0; }
  .prose :global(ul), .prose :global(ol) { padding-left: 1.4em; }
  .prose :global(li) { margin: 6px 0; }
  .prose :global(a) { color: var(--color-orange-ink); text-underline-offset: 3px; }
  .prose :global(code) { font-family: var(--font-mono); font-size: 0.86em; background: var(--nav-hover-bg); padding: 1px 5px; border-radius: 4px; }
  .prose :global(pre) { background: var(--cmd-bg); color: var(--cmd-text); border: 1px solid var(--cmd-border); border-radius: var(--radius-lg); padding: 14px 16px; overflow-x: auto; line-height: 1.55; }
  .prose :global(pre code) { background: none; padding: 0; }
  .prose :global(.table-wrap) { overflow-x: auto; }
  .prose :global(table) { width: 100%; border-collapse: collapse; font-size: 0.94rem; background: var(--color-surface); }
  .prose :global(th), .prose :global(td) { border: 1px solid var(--color-border); padding: 9px 12px; text-align: left; vertical-align: top; }
  .prose :global(.shot) { display: block; width: 100%; height: auto; margin: 20px 0; border: 1px solid var(--color-border); border-radius: var(--radius-lg); box-shadow: var(--shadow-card); }
  .prose :global(.shot-phone) { max-width: 300px; margin-inline: auto; }
  .prose :global(.callout) { margin: 18px 0; padding: 12px 16px; border: 1px solid var(--color-border); border-left: 4px solid var(--color-orange); border-radius: var(--radius); background: var(--color-surface); }
  .prose :global(.callout > :last-child) { margin-bottom: 0; }
  .prose :global(.callout-title) { margin: 0 0 4px; font-size: var(--text-xs); font-weight: 700; letter-spacing: var(--tracking-label); text-transform: uppercase; color: var(--text-secondary); }
  .prose :global(.callout p:not(.callout-title)) { margin: 6px 0; }
  .prose :global(.callout-technical) { border-left-color: var(--color-blue); }
  .prose :global(.callout-important) { border-left-color: var(--color-red); }
  .prose :global(.callout-soon) { border-left-color: var(--text-dim); }

  .pager { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 48px; }
  .pager a { display: flex; flex-direction: column; gap: 2px; padding: 12px 16px; border: 1px solid var(--color-border); border-radius: var(--radius-lg); background: var(--color-surface); text-decoration: none; font-weight: 600; }
  .pager a:hover { border-color: var(--color-orange-dim); }
  .pager span { font-size: var(--text-xs); font-weight: 400; color: var(--text-tertiary); }
  .pager .next { grid-column: 2; text-align: right; }

  @media (max-width: 860px) {
    .docs { grid-template-columns: minmax(0, 1fr); gap: 20px; padding-top: 16px; }
    .side-toggle { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px; border: 1px solid var(--color-border); border-radius: var(--radius); background: var(--color-surface); color: var(--text-primary); font: inherit; font-weight: 600; cursor: pointer; }
    .side-menu { position: static; max-height: none; display: none; margin-top: 10px; padding: 12px; border: 1px solid var(--color-border); border-radius: var(--radius-lg); background: var(--color-surface); }
    .side-menu.open { display: block; }
    .side-menu li a { padding: 11px 10px; }
    :global(html:not(.js)) .side-toggle { display: none; }
    :global(html:not(.js)) .side-menu { display: block; }
  }
</style>
