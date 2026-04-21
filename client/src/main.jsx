import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { LoginModalProvider } from './context/LoginModalProvider.jsx'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <LoginModalProvider>
      <App />
    </LoginModalProvider>
  </BrowserRouter>,
)
