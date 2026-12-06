import { Chart as ChartJS, ArcElement, BarElement, CategoryScale, Legend, LinearScale, Tooltip } from 'chart.js'

ChartJS.register(ArcElement, BarElement, CategoryScale, Legend, LinearScale, Tooltip)

ChartJS.defaults.font.family = "'Archivo', ui-sans-serif, system-ui, sans-serif"
ChartJS.defaults.font.size = 11
ChartJS.defaults.color = '#5c6d63'
