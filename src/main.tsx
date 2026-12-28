import { createRoot } from 'react-dom/client'

// The request path opens from a message, on a phone, for someone who has never been here.
// It loads on its own, without the rest of the app. What the server drew stays until then.
const root = window.__REQUEST_PAGE__ ? import('./requestPath/Root') : import('./AppRoot')

// After a new version goes up, a page left open asks for parts that are gone. Drafts are kept on the device.
window.addEventListener('vite:preloadError', () => window.location.reload())

root.then(({ default: Root }) => createRoot(document.getElementById('root')!).render(<Root />))
