import { createRoot } from 'react-dom/client';
import '@vscode/codicons/dist/codicon.css';
import { App } from './App.js';
import { HintProvider } from './components/Hint.js';
import { ThemeProvider } from './utils/themeUtils.js';
import './styles/index.css';

const root = createRoot(document.getElementById('root')!);
root.render(
  <ThemeProvider>
    <HintProvider>
      <App />
    </HintProvider>
  </ThemeProvider>,
);
