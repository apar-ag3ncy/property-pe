import contact from './contact-actions.module.css'
import motion from './agent-portrait.module.css'

const jacket =
  'M10 177Q15 150 39 143L62 133H106L132 145Q150 151 154 181C133 209 34 214 10 177Z'
const profile =
  'M34 74Q17 31 37 26Q40 11 65 12C79 13 95 14 107 5Q108 10 106 13Q121 11 126 7Q128 15 121 21Q143 21 137 45L135 61L135 76Q147 71 143 88Q141 100 134 101Q128 141 94 144Q63 145 47 115Q31 109 31 88Z'
const mobile =
  'M14 71L25 68Q31 66 33 74L49 132Q51 139 44 141L33 144Q27 146 25 138L9 79Q7 73 14 71Z'

export function AgentPortrait() {
  return (
    <span className={contact.portrait} data-agent-portrait="" aria-hidden>
      <svg
        viewBox="0 -8 160 216"
        width="80"
        height="108"
        strokeLinejoin="round"
        strokeLinecap="round"
        focusable="false"
      >
        {/* Stationary shoulders, open collar and house pin. */}
        <path d={jacket} stroke="#fff" strokeWidth="10" />
        <path d={jacket} fill="#20232d" stroke="#14131a" strokeWidth="3" />
        <path fill="#414652" d="M121 143L139 151Q146 155 149 166Q140 156 122 155ZM144 166L142 188L132 192Z" />
        <path fill="#fffaf3" d="M55 135L106 132L112 146L88 199L56 159Z" />
        <path fill="#ac553b" stroke="#35202a" strokeWidth="3" d="M61 109L63 136L88 158L108 136L108 112Z" />
        <path fill="#733325" d="M66 124L105 137L91 151Z" />
        <path fill="#cbd1d5" d="M85 158L80 174L62 152ZM89 158L101 172L109 146ZM90 164L88 193L85 168Z" />
        <path fill="white" stroke="#21202a" strokeWidth="2.6" d="M62 129L87 157L75 166L52 139ZM107 130L88 157L101 164L114 140Z" />
        <path fill="#535963" stroke="#171822" strokeWidth="3" d="M52 136L39 151L51 156L44 164L84 201ZM113 135L126 151L115 157L122 163L91 201Z" />
        <path fill="#edbd66" d="M116 170L124 163L132 170L130 171V178H125V173H122V178H118V171Z" />

        <g className={motion.head}>
          <path fill="none" stroke="#fff" strokeWidth="10" d="M55 130Q34 113 34 74Q17 31 37 26Q40 11 65 12C79 13 95 14 107 5Q108 10 106 13Q121 11 126 7Q128 15 121 21Q143 21 137 45L135 61L135 76Q147 71 143 88Q141 100 134 101Q131 121 116 135" />
          <path d={profile} fill="#261e24" stroke="#211b22" strokeWidth="3" />
          <path fill="#e99360" stroke="#43202a" strokeWidth="3" d="M130 80Q145 66 143 84Q142 98 131 100Z" />
          <path fill="#a94c34" d="M134 86Q142 77 139 87L134 93Z" />
          <path fill="#f6ad72" stroke="#321e20" strokeWidth="3" d="M40 54Q50 26 91 24Q131 23 133 57L134 88C135 118 118 138 95 139C65 140 45 116 41 93Z" />
          <path fill="#dd784d" d="M45 68L48 41Q68 47 119 29C111 52 64 46 58 63L53 85Q54 109 75 122L65 123L46 104Z" />
          <path fill="#ffcd94" d="M73 53Q96 49 110 41Q122 38 125 55Q102 48 73 53Z" />
          <path fill="#e48658" d="M97 81L105 94L99 99L88 97Z" />
          <path fill="#f58a66" d="M54 99Q62 95 73 100Q70 109 59 106ZM117 99Q125 94 132 96Q126 105 117 104Z" />

          {/* Swept hair and silver temples. */}
          <path fill="#202028" stroke="#1a1821" strokeWidth="3" d="M38 84Q28 72 27 47Q26 29 39 26C44 5 80 20 107 5L104 14Q119 13 126 7Q127 15 120 22Q144 20 136 49L134 70L129 69Q130 47 115 34Q100 45 65 42Q52 40 50 55L48 82Z" />
          <path fill="#474955" d="M36 46Q27 32 44 30C53 9 80 27 102 12Q94 26 64 24Q44 24 36 46ZM61 33Q105 29 119 17Q106 37 61 33Z" />
          <path fill="#85848b" d="M40 34Q47 18 74 21Q49 24 40 34ZM80 37Q105 32 111 27Q102 36 80 37Z" />
          <path fill="#9da0a2" d="M32 50L44 64L45 54L48 85L40 80ZM124 42Q137 47 134 69L131 70Z" />
          <path fill="#61646e" d="M31 59L44 71L45 77Z" />
          <path fill="#ef9c69" stroke="#382127" strokeWidth="3" d="M47 81C33 60 19 77 28 94Q34 106 47 103" />
          <path fill="none" stroke="#a44a39" strokeWidth="4" d="M34 84Q41 80 43 94" />

          {/* Trimmed beard, moustache and smile. */}
          <path fill="#29252a" d="M45 82Q54 91 57 103L65 112Q68 100 83 100L95 102L106 99Q119 97 122 107L133 91Q135 139 96 144Q62 146 48 110Z" />
          <path fill="#67636a" d="M46 93L64 121L56 116L68 130Q50 120 46 93ZM132 101L119 124L126 119L119 131Q131 122 132 101ZM78 134L99 139L89 140Z" />
          <g className={motion.smile}>
            <path fill="#51212b" stroke="#211920" strokeWidth="3" d="M72 109Q95 114 118 106Q112 128 96 128Q82 128 72 109Z" />
            <path fill="#fffdf5" d="M73 109Q96 114 117 106L113 114Q101 121 80 117Z" />
            <path fill="#f58076" d="M87 123Q96 119 104 124Q96 129 87 123Z" />
          </g>
          <path fill="#232027" d="M68 112Q68 103 89 100L96 103L102 100Q115 98 121 109Q116 105 102 109L95 107L87 110Q74 107 68 112Z" />
          <path fill="#eda06e" stroke="#8b3c2a" strokeWidth="2.7" d="M96 84Q98 89 103 94Q105 99 96 101L89 99" />
          <path fill="#ffcf90" d="M94 91L99 95L93 96Z" />

          <g className={motion.brows} fill="#2d2021">
            <path d="M52 61Q59 48 78 55Q85 60 78 62Q64 57 52 61Z" />
            <path d="M104 60Q99 56 108 53Q123 48 129 58Q118 55 104 60Z" />
          </g>
          <g className={motion.eyes}>
            <path fill="#fff9ef" d="M55 84Q64 65 81 81Q72 93 55 84ZM104 81Q113 64 126 80Q120 91 104 81Z" />
            <g className={motion.gaze} fill="#251a1d">
              <ellipse cx="69" cy="81" rx="6.6" ry="7.9" />
              <ellipse cx="115" cy="79" rx="6.3" ry="7.6" />
              <circle cx="71" cy="78" r="2.3" fill="#fff" />
              <circle cx="117" cy="76" r="2.3" fill="#fff" />
            </g>
            <path fill="none" stroke="#341e21" strokeWidth="3" d="M55 83Q65 67 80 80M104 80Q114 65 126 79" />
          </g>
          <path className={motion.lids} opacity="0" stroke="#372127" fill="none" strokeWidth="3" d="M56 82Q68 88 80 81M104 80Q116 86 126 79" />
          <g fill="none" stroke="#171a24" strokeWidth="4.5">
            <path d="M46 71Q62 64 87 69Q91 94 71 97Q46 100 46 71ZM99 69Q116 62 136 67Q140 92 122 94Q101 97 99 69Z" />
            <path d="M87 73Q93 68 99 73M46 72L33 69M136 69H139" />
          </g>
          <path stroke="#ffefd0" fill="none" strokeWidth="2.4" d="M52 76L54 82M130 71L131 75" />
        </g>

        {/* Phone, fingers and cuff sit in front of the moving head. */}
        <path fill="none" stroke="white" strokeWidth="10" d="M15 100L9 79Q7 73 14 71L25 68Q31 66 33 74" />
        <path d={mobile} fill="#0d7358" stroke="#171922" strokeWidth="4" />
        <path fill="#2aa882" d="M12 75L26 71L41 127L27 128Z" />
        <path fill="#103931" d="M24 72L28 71L46 137L42 138Z" />
        <circle cx="18" cy="79" r="4.2" fill="#192525" />
        <circle cx="17" cy="78" r="1.5" fill="#a1d9c8" />
        <path fill="none" stroke="#fff" strokeWidth="10" d="M14 95Q5 97 9 112Q5 125 15 137L18 144L8 171L10 177" />
        <path fill="#f3a16b" stroke="#41222a" strokeWidth="3" d="M20 153L17 140Q7 130 8 119L10 105Q5 96 14 92L25 90Q32 90 31 97L28 100Q38 100 34 110Q42 113 36 120Q45 123 38 131L42 143Z" />
        <path fill="#c76b4a" d="M12 112Q11 125 35 132L37 141L22 145L19 138Q10 131 12 112Z" />
        <path fill="none" stroke="#953e30" strokeWidth="2.8" d="M28 100L15 104M34 110L19 114M36 120L23 124" />
        <path fill="#fff" stroke="#21212b" strokeWidth="3" d="M16 144L42 137L46 150L17 160Z" />
        <path fill="#343842" stroke="#171822" strokeWidth="3" d="M13 155L46 145L58 200Q23 197 8 177Z" />
        <path fill="#5c626b" d="M12 176L17 158L40 151L20 164Z" />
        <circle cx="40" cy="160" r="3" fill="#f4c473" />
      </svg>
    </span>
  )
}
