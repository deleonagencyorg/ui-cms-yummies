type Side = 'left' | 'right' | 'top' | 'bottom'

export interface ArchitectureComponent {
  id: string
  type: 'frontend' | 'backend' | 'database' | 'cloud' | 'security' | 'messagebus' | 'external'
  /** Icon in the corner; the type's own icon by default. */
  sigil?: string
  label: string
  sublabel?: string
  /** Accessible name; the label by default. */
  ariaLabel?: string
  pos: [number, number]
  size: [number, number]
}

export interface ArchitectureConnection {
  id?: string
  from: string
  to: string
  label?: string
  variant?: 'default' | 'emphasis' | 'security' | 'dashed'
  fromSide?: Side
  toSide?: Side
  via?: [number, number][]
  labelAt?: [number, number]
}

export interface ArchitectureDiagram {
  meta: { title: string; viewBox: [number, number] }
  components: ArchitectureComponent[]
  connections: ArchitectureConnection[]
}

/** Returns the diagram as SVG markup. Every text is escaped. */
export function renderArchitecture(diagram: ArchitectureDiagram): string
