
import { useParams } from 'react-router-dom'
import {
  CalendarDays,
  Utensils,
  BookOpen,
  Activity,
  Moon,
  Sparkles,
  BarChart3,
} from 'lucide-react'

const pageDetails: Record<string, { title: string; description: string; icon: typeof CalendarDays }> = {
  routine: {
    title: 'My Routine',
    description: 'Plan your day and build consistent habits.',
    icon: CalendarDays,
  },
  nutrition: {
    title: 'Nutrition',
    description: 'Track your meals and understand your nutrition.',
    icon: Utensils,
  },
  study: {
    title: 'Study Planner',
    description: 'Organise your subjects, tasks and study sessions.',
    icon: BookOpen,
  },
  activity: {
    title: 'Activity',
    description: 'Monitor your steps, exercise and screen time.',
    icon: Activity,
  },
  sleep: {
    title: 'Sleep',
    description: 'Understand your sleep schedule and patterns.',
    icon: Moon,
  },
  ai: {
    title: 'Elora AI',
    description: 'Your intelligent personal productivity companion.',
    icon: Sparkles,
  },
  analytics: {
    title: 'Analytics',
    description: 'Explore your daily, weekly and monthly progress.',
    icon: BarChart3,
  },
}

function FeaturePage() {
  const { section } = useParams()
  const page = pageDetails[section || '']
  const Icon = page?.icon

  if (!page || !Icon) {
    return <h2>Page not found</h2>
  }

  return (
    <div style={{ padding: '40px' }}>
      <Icon size={35} />
      <h1>{page.title}</h1>
      <p>{page.description}</p>
      <p>We're building this section of Elora. Stay tuned!</p>
    </div>
  )
}

export default FeaturePage
