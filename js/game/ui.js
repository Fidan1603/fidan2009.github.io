(function () {
  function bouquetMarkup() {
    return `
      <svg class="tulip-bouquet" viewBox="0 0 420 300" role="img" aria-labelledby="bouquet-title bouquet-description">
        <title id="bouquet-title">A bouquet of five tulips</title>
        <desc id="bouquet-description">Five cupped tulips in red, pink, yellow, and orange, with green stems, leaves, and a ribbon.</desc>
        <g class="bouquet-stems" fill="none" stroke="#54805B" stroke-linecap="round">
          <path d="M208 267 105 83M210 267 151 61M212 267 204 45M214 267 262 66M216 267 314 93" stroke-width="8"/>
        </g>
        <g fill="#54805B" stroke="#6E1E3B" stroke-width="3">
          <path d="M164 213q-56-51-72-16 30 39 83 36z"/>
          <path d="M203 235q-9-67 29-78 20 48-15 93z"/>
          <path d="M231 203q47-50 72-25-16 43-66 49z"/>
          <path d="M186 176q-40-48-66-34 16 41 59 56z"/>
          <path d="M236 244q33-54 62-42-10 45-52 60z"/>
        </g>
        <g class="tulip-flowers" stroke="#6E1E3B" stroke-width="4" stroke-linejoin="round">
          <g transform="translate(78 34)">
            <path fill="#D94C4C" d="M0 49Q-12 20-6 2l16 16L20 0l11 18L47 4q8 23-5 47Q21 61 0 49z"/>
            <path fill="#F07A75" d="M1 48Q13 24 20 0l8 47q-12 15-27 1z"/>
          </g>
          <g transform="translate(127 15)">
            <path fill="#E58AA6" d="M0 52Q-13 22-4 0l15 18L22 1l12 18L49 3q5 29-8 49Q20 64 0 52z"/>
            <path fill="#F2B1C4" d="M1 50Q14 24 22 1l7 48q-13 14-28 1z"/>
          </g>
          <g transform="translate(182 5)">
            <path fill="#F9DD8A" d="M0 54Q-12 22-5 0l16 18L22 0l12 18L49 2q7 29-8 52Q20 65 0 54z"/>
            <path fill="#FFF0B8" d="M1 52Q14 24 22 0l8 50q-14 15-29 2z"/>
          </g>
          <g transform="translate(239 17)">
            <path fill="#E88B36" d="M0 51Q-12 22-5 1l16 17L22 0l12 18L49 4q6 27-8 48Q20 64 0 51z"/>
            <path fill="#F5B456" d="M1 49Q14 23 22 0l8 48q-13 16-29 1z"/>
          </g>
          <g transform="translate(292 43)">
            <path fill="#D94C4C" d="M0 48Q-12 21-4 0l15 17L22 0l12 17L48 3q7 26-8 47Q20 61 0 48z"/>
            <path fill="#F07A75" d="M1 47Q14 22 22 0l7 46q-13 14-28 1z"/>
          </g>
        </g>
        <g class="bouquet-ribbon" stroke="#6E1E3B" stroke-width="4" stroke-linejoin="round">
          <path fill="#A5BDE1" d="m187 218 45 4-5 27-19 20-4-26-19 19-17-24z"/>
          <path fill="#F9DD8A" d="m184 217 49 4-3 15-48-4z"/>
        </g>
      </svg>`;
  }

  window.LibraryUI = { bouquetMarkup };
})();
