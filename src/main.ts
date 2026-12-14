import App from './ui/components/App'
import './ui/styles.css'

const root = document.getElementById('app')
if (!root) throw new Error('App root element not found')

new App().render(root)
