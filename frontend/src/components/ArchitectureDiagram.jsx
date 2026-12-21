import { useState } from 'react'
import { Database, Blocks, ServerCog, Mail, Truck, HardDrive } from 'lucide-react'
const services = [
  [
    Blocks,
    'Client',
    'React + Vite',
    'Redux Toolkit and RTK Query manage the cart and fetch data from the API.',
  ],
  [
    ServerCog,
    'API',
    'Express.js',
    'Zod checks the request. JWT authenticates the session and Argon2 protects stored passwords.',
  ],
  [Database, 'Database', 'MongoDB', 'Mongoose maps product, customer and order records to documents.'],
  [HardDrive, 'Media', 'AWS S3', 'S3 stores product images. The database keeps the object references.'],
  [Mail, 'Email', 'Resend', 'The email integration delivers confirmations to customers.'],
  [Truck, 'Courier', 'Steadfast', 'The delivery service receives shipping details for fulfillment.'],
]
export default function ArchitectureDiagram() {
  const [active, setActive] = useState(1)
  return (
    <div className="diagram">
      <div className="flow">
        <svg aria-hidden="true" viewBox="0 0 600 200" preserveAspectRatio="none">
          <path
            d="M100 48H500 M300 48V100H100V158 M300 100H500V158 M300 100V158"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="m196 44 7 4-7 4m200-8 7 4-7 4M96 101l4 7 4-7m192 0 4 7 4-7m192 0 4 7 4-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        </svg>
        {services.map(([Icon, role, name], i) => (
          <button key={name} onClick={() => setActive(i)} aria-pressed={i === active}>
            <Icon size={20} />
            <small>{role}</small>
            <strong>{name}</strong>
          </button>
        ))}
      </div>
      <p aria-live="polite">
        <b>{services[active][2]}</b> · {services[active][3]}
      </p>
    </div>
  )
}
