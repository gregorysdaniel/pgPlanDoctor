import { ref } from 'vue'

export type AppTheme = 'dark' | 'light'

// O mesmo nome é lido pelo script de index.html, que aplica o tema antes da primeira pintura.
const STORAGE_KEY = 'pg-plan-doctor-theme'

const theme = ref<AppTheme>('dark')

function applyTheme(): void {
  document.documentElement.dataset.theme = theme.value
}

export function initializeTheme(): void {
  try {
    theme.value = window.localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    theme.value = 'dark'
  }
  applyTheme()
}

function toggleTheme(): void {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  applyTheme()

  try {
    window.localStorage.setItem(STORAGE_KEY, theme.value)
  } catch {
    // A troca continua válida durante a sessão quando o armazenamento está indisponível.
  }
}

export function useTheme() {
  return { theme, toggleTheme }
}
