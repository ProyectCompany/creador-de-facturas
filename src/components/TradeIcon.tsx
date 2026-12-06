import {
  Briefcase,
  Code2,
  Droplets,
  Globe,
  Hammer,
  Smartphone,
  Wrench,
  Zap,
} from 'lucide-react'
import type { TradeId } from '../types/invoice'

interface TradeIconProps {
  tradeId: TradeId
  className?: string
  size?: number
}

export function TradeIcon({ tradeId, className = '', size = 18 }: TradeIconProps) {
  switch (tradeId) {
    case 'electricista':
      return <Zap size={size} className={className} />
    case 'plomero':
      return <Droplets size={size} className={className} />
    case 'albanil':
      return <Hammer size={size} className={className} />
    case 'tecnico-celulares':
      return <Smartphone size={size} className={className} />
    case 'mecanico':
      return <Wrench size={size} className={className} />
    case 'dev-web':
      return <Globe size={size} className={className} />
    case 'dev-sistemas':
      return <Code2 size={size} className={className} />
    default:
      return <Briefcase size={size} className={className} />
  }
}
