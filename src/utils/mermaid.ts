// The diagram renderer, loaded on demand by MermaidDiagram.astro. Going through this
// file keeps the built script name (mermaid.<hash>.js) the same across Mermaid
// versions, so the browser tests can block it and check when it loads.
export { default } from 'mermaid';
