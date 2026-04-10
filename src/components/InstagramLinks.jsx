import { MASTER } from '../config/shine.config'

const ACCOUNT_LABELS = ['TopNails', 'Shine Beauty']

function InstagramIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" stroke="#E1306C" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" stroke="#E1306C" strokeWidth="2" />
      <circle cx="17.5" cy="6.5" r="1.2" fill="#E1306C" />
    </svg>
  )
}

export default function InstagramLinks({ buttonClassName = 'py-2.5', title, titleClassName = 'mb-2 text-center text-xs', titleStyle, wrapperClassName = 'mx-4 mt-2', divider = false }) {
  return (
    <div
      className={wrapperClassName}
      style={divider ? { borderTop: '0.5px solid #F0D8D8' } : undefined}
    >
      {title && (
        <p className={titleClassName} style={titleStyle ?? { color: '#b89898' }}>
          {title}
        </p>
      )}
      <div className="flex gap-2">
        {MASTER.instagram.map((url, i) => (
          <a
            key={i}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex flex-1 items-center justify-center gap-2 rounded-2xl text-xs font-medium ${buttonClassName}`}
            style={{
              background: '#fff',
              border: '0.5px solid #F0D8D8',
              color: '#3d2a2a',
            }}
          >
            <InstagramIcon />
            {ACCOUNT_LABELS[i] ?? 'Instagram'}
          </a>
        ))}
      </div>
    </div>
  )
}
