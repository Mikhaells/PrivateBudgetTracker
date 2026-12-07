import { Chart as ChartJS, ArcElement, BarElement, CategoryScale, Legend, LinearScale, Tooltip } from 'chart.js'

ChartJS.register(ArcElement, BarElement, CategoryScale, Legend, LinearScale, Tooltip)

ChartJS.defaults.font.family = "'Golos Text', ui-sans-serif, system-ui, sans-serif"
ChartJS.defaults.font.size = 12
ChartJS.defaults.color = '#59606e'
