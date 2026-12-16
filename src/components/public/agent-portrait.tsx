import { useId } from 'react'
import contact from './contact-actions.module.css'
import motion from './agent-portrait.module.css'

const hairline =
  'M35 73C29 57 25 31 45 27C51 8 79 14 103 5L102 11Q113 10 118 6Q119 14 114 18C134 19 137 38 129 69'

export function AgentPortrait() {
  const id = useId()

  return (
    <span className={contact.portrait} data-agent-portrait="" aria-hidden>
      <svg
        viewBox="0 0 160 192"
        width="80"
        height="96"
        strokeLinejoin="round"
        strokeLinecap="round"
        focusable="false"
      >
        <defs>
          <linearGradient id={id + 'back'} x2="70%" y2="100%">
            <stop stopColor="#e4f6f0" />
            <stop offset="1" stopColor="#85bbaa" />
          </linearGradient>
          <radialGradient id={id + 'skin'} cx="65%" cy="35%" r="72%">
            <stop stopColor="#ffce9a" />
            <stop offset=".64" stopColor="#eea16b" />
            <stop offset="1" stopColor="#c06a46" />
          </radialGradient>
          <linearGradient id={id + 'hair'} x2="25%" y2="100%">
            <stop stopColor="#494852" />
            <stop offset=".5" stopColor="#252630" />
            <stop offset="1" stopColor="#15161e" />
          </linearGradient>
          <linearGradient id={id + 'suit'} x2="15%" y2="100%">
            <stop stopColor="#36465b" />
            <stop offset="1" stopColor="#101a2a" />
          </linearGradient>
        </defs>

        {/* The jacket follows the lower arc of the frame. */}
        <circle cx="80" cy="112" r="80" fill="white" />
        <circle cx="80" cy="112" r="75" fill={'url(#' + id + 'back)'} />
        <path fill={'url(#' + id + 'suit)'} d="M10 139Q15 132 32 128L59 119H101L128 128Q145 132 150 139A75 75 0 0 1 10 139Z" />
        <path fill="#e3ebf3" d="M51 122H109L88 186Q80 188 72 186Z" />
        <path fill="#bc6947" d="M59 92H101V128L80 146L59 128Z" />
        <path fill="#8c452f" d="M59 106L101 110V128L77 136L59 126Z" />
        <path fill="#acbbcc" d="M51 121L80 142L109 121L101 157L80 148L59 157Z" />
        <path fill="#0e514b" d="M68 144L80 141L92 144L85 155L92 185Q80 188 68 185L75 155Z" />
        <path fill="#228174" d="M71 145H86L76 153ZM76 157L81 156L72 184Z" />
        <path fill="#fff" d="M58 116L80 141L63 154L48 126ZM102 116L80 141L97 154L112 126Z" />
        <path fill="#536379" d="M54 117L33 132L47 139L37 145L71 185ZM106 117L127 132L113 139L123 145L89 185Z" />
        <path fill="#334158" d="M54 117L41 131L51 138L43 145L71 185ZM106 117L119 131L109 138L117 145L89 185Z" />
        <path fill="#ffda89" d="M117 150L124 144L131 150H129V156H125V152H123V156H119V150Z" />

        <g className={motion.head}>
          <path d={hairline} fill="none" stroke="#fff" strokeWidth="7" />
          <path fill="#d57d54" d="M41 71C26 55 19 72 29 88Q32 94 42 93ZM122 71C139 55 144 74 133 88Q130 93 121 93Z" />
          <path fill="none" stroke="#a74f37" strokeWidth="3" d="M30 75Q34 69 38 82M134 74Q131 69 127 81" />
          <path fill={'url(#' + id + 'skin)'} d="M36 57C35 29 57 21 83 21C113 21 127 34 127 59L125 85Q123 110 100 121Q84 130 66 122Q40 112 37 86Z" />
          <path fill="#ba613c" opacity=".45" d="M38 53L49 29L112 23L108 38Q101 32 91 36C74 43 51 39 48 55L44 84L38 76Z" />

          {/* Side part and silver temples. */}
          <path d={hairline + 'L123 83L119 52Q118 40 105 32C91 42 52 33 47 49L43 81Z'} fill={'url(#' + id + 'hair)'} />
          <path fill="#65636e" d="M40 40Q46 18 75 17L98 12C82 24 52 16 40 40ZM63 32Q96 28 110 17Q102 31 63 32Z" />
          <path fill="#a8a5aa" d="M44 32Q52 20 70 20Q53 24 44 32Z" />
          <path fill="#82818a" d="M33 46L41 59L45 51L42 79L36 68ZM119 46Q126 50 129 60L124 76Z" />
          <path fill="#d7d4ce" d="M36 55L40 61L41 70ZM122 52L126 57L125 64Z" />
          <path fill="#d86c52" opacity=".43" d="M46 86Q55 80 65 86Q56 95 46 86ZM102 86Q114 80 121 85Q112 93 102 86Z" />

          {/* Close-cropped beard and smile. */}
          <path fill={'url(#' + id + 'hair)'} d="M37 70L43 75C45 93 54 99 61 101Q64 92 76 92L83 94L89 92Q101 92 105 100Q121 92 122 74L127 69L125 91Q123 109 102 123C93 130 74 131 63 124Q40 112 38 92Z" />
          <path fill="#6b6b73" d="M40 83Q48 101 59 109L52 106L62 119Q43 107 40 83ZM123 84Q121 106 102 119L113 105L108 108Z" />
          <path fill="#52515a" d="M69 118Q83 124 99 117Q85 129 69 118Z" />
          <g className={motion.smile}>
            <path fill="#9b5143" d="M62 100Q82 105 104 99Q96 114 83 114Q70 114 62 100Z" />
            <path fill="#fffaf0" d="M62 100Q82 105 104 99Q84 120 62 100Z" />
          </g>
          <path fill="#a75236" d="M79 76L78 85Q74 90 81 91Q85 94 91 89L87 86L84 74Z" />
          <path fill="#ef9d66" d="M79 75L78 85Q74 89 81 89Q84 91 90 87L86 82L83 75Z" />
          <path fill="#ffcb90" d="M82 77L86 86L81 86Z" />

          <g className={motion.brows} fill="#332523">
            <path d="M47 55Q55 44 72 50Q78 53 73 56Q58 51 47 55Z" />
            <path d="M92 55Q87 50 98 49Q113 46 118 55Q106 51 92 55Z" />
          </g>
          <g className={motion.eyes}>
            <path fill="#fffdf7" d="M50 73Q60 60 72 72Q62 81 50 73ZM93 72Q104 60 115 72Q105 81 93 72Z" />
            <g className={motion.gaze} fill="#30201e">
              <circle cx="61.5" cy="72" r="5.7" />
              <circle cx="103.5" cy="71.5" r="5.7" />
              <circle cx="63" cy="70" r="1.9" fill="white" />
              <circle cx="105" cy="69.5" r="1.9" fill="white" />
            </g>
            <path fill="none" stroke="#492723" strokeWidth="2.4" d="M50 72Q60 61 72 72M93 72Q104 60 115 71" />
          </g>
          <path className={motion.lids} opacity="0" stroke="#472822" fill="none" strokeWidth="2.6" d="M50 72Q61 78 72 72M93 72Q104 78 115 71" />
          <g fill="none" stroke="#242632" strokeWidth="3.4">
            <path d="M42 63Q55 59 77 63C79 78 74 84 61 84Q41 85 42 63ZM88 63Q105 58 123 62Q124 84 105 84C92 84 87 79 88 63Z" />
            <path d="M77 66Q82 62 88 66M42 64L34 62M123 63L130 62" />
          </g>
          <path stroke="#ffdf9c" strokeWidth="2.2" d="M38 63L41 64M124 63H127" />
        </g>
      </svg>
    </span>
  )
}
