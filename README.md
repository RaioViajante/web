<img align="right" src="packages/design/assets/stickers/sitting.png" alt="RaioViajante" width="190">

my corner of the internet.<br>
four small sites, one design system, a photo roll with its own, and short links.

<pre>
00. <a href="https://raioviajante.com">index</a> ···················· who, what, where
01. <a href="https://dump.raioviajante.com">dump</a> ····················· writing
02. <a href="https://docs.raioviajante.com">docs</a> ····················· documentation
03. <a href="https://lab.raioviajante.com">lab</a> ······················ experiments, things may break
04. <a href="https://roll.raioviajante.com">roll</a> ····················· photos, learning as I go
05. <a href="https://go.raioviajante.com">go</a> ······················· short links
</pre>

<br clear="right">

#### what's inside

```
apps/              one folder per site, and go
packages/design/   shared visual language and behavior
packages/observability/   server logs of root and dump
site/ seo/ security/   neutral config, SEO helpers, HTTP policy
e2e/ perf/ links/ commits/   browser, speed, link and commit checks
docs/              the long version of everything
```

#### run it

```
pnpm install
pnpm --filter ./apps/<site> dev
pnpm validate
```

#### read next

<pre>
<a href="docs/architecture.md">architecture.md</a> ·············· how the pieces fit
<a href="docs/design-system.md">design-system.md</a> ············· how it looks and sounds
<a href="docs/blocks.md">blocks.md</a> ···················· code and content blocks
<a href="docs/development.md">development.md</a> ··············· install, run, validate
<a href="docs/i18n.md">i18n.md</a> ······················ english and portuguese
<a href="docs/deployment.md">deployment.md</a> ················ how it ships
<a href="docs/operations.md">operations.md</a> ················ checks before and after a push
<a href="CONTRIBUTING.md">CONTRIBUTING.md</a> ·············· setup, checks, commits
<a href="SECURITY.md">SECURITY.md</a> ·················· reporting a vulnerability
<a href="AGENTS.md">AGENTS.md</a> ···················· rules for whoever touches the code
</pre>

#### license

<pre>
code ························· <a href="LICENSE">MIT</a>
docs ························· <a href="apps/docs/src/content/docs/LICENSE">CC BY 4.0</a>
posts ························ <a href="apps/dump/content/posts/LICENSE">all rights reserved</a>
artwork + character ·········· <a href="packages/design/assets/LICENSE">all rights reserved</a>
photos + notes (roll) ········ <a href="apps/roll/src/photos/LICENSE">all rights reserved</a>
client demos ················· <a href="apps/root/public/work/LICENSE">all rights reserved</a>
fonts ························ <a href="packages/design/fonts/OFL-NotoSansMono.txt">SIL OFL 1.1</a>
</pre>

<p align="center"><sub>best viewed with the sound on · <a href="mailto:mail@raioviajante.com">mail@raioviajante.com</a></sub></p>
