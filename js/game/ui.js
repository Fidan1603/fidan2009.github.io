(function () {
  const projectCards = [
    {
      title: "Logic Gates on a Breadboard",
      image: "project1-placeholder.svg",
      summary: "I built AND, OR, and NOT gates with transistors, resistors, LEDs, and jumper wires. When an LED stayed dark, I checked the breadboard rows and learned how the transistor worked as a switch.",
      href: "projects.html#project-1",
      link: "Open the Project 1 write-up"
    },
    {
      title: "Hour of Code / Hour of AI",
      image: "project2-placeholder.svg",
      summary: "We taught algorithm activities at Kalbajar District Full Secondary School No. 18. Walking through examples helped students more than definitions on their own.",
      href: "projects.html#project-2",
      link: "Open the Hour of Code write-up"
    },
    {
      title: "Line-Following Robot",
      image: "project3-placeholder.svg",
      summary: "Our 19-person team programmed and tested a LEGO Mindstorms EV3. The move blocks drifted; I tested it on the track and edited the video.",
      href: "projects.html#project-3",
      link: "Open the Robotics write-up"
    }
  ];

  const stationContent = {
    education: `
      <p class="eyebrow">THE DESK / STAMP 01</p>
      <div class="dialog-content">
        <h2 id="dialog-title">Education</h2>
        <p>I graduated from School No. 72. I entered ADA University through the DIM entrance exam with a score of 660.1.</p>
        <p>I'm a first-year Computer Engineering student at ADA University in Baku, and I hope to work in AI engineering.</p>
        <span class="dialog-stamp">FILED: ADA UNIVERSITY</span>
      </div>`,
    skills: `
      <p class="eyebrow">THE TOOLBOX / STAMP 02</p>
      <div class="dialog-content">
        <h2 id="dialog-title">Tools I keep handy</h2>
        <ul><li>Programming</li><li>Web designing</li><li>Debugging</li><li>Troubleshooting</li><li>Collaborating</li></ul>
        <p class="annotation">I start with the actual symptom: the LED didn't light, so I checked the rows and wires.</p>
      </div>`,
    projects: `
      <p class="eyebrow">THE BOOKSHELF / STAMP 03</p>
      <div class="dialog-content">
        <h2 id="dialog-title">Three books from class</h2>
        <div class="dialog-projects">
          ${projectCards.map((project) => `
            <article class="dialog-project">
              <img src="assets/img/projects/${project.image}" alt="${project.title} image placeholder">
              <div><h3>${project.title}</h3><p>${project.summary}</p><a href="${project.href}">${project.link}</a></div>
            </article>`).join("")}
        </div>
      </div>`,
    activities: `
      <p class="eyebrow">THE NOTICEBOARD / STAMP 04</p>
      <div class="dialog-content">
        <h2 id="dialog-title">Clubs and activities</h2>
        <ul><li>AI Club: I attend events and workshops.</li><li>Math Club: I solve problems with other members.</li><li>Cinema Club: I watch and discuss films and join activities such as <em>Soul</em>.</li><li>I volunteer at ADA University.</li></ul>
        <!-- TODO: ask Fidan what her volunteer role involves. -->
      </div>`,
    contact: `
      <p class="eyebrow">THE TELEPHONE / STAMP 05</p>
      <div class="dialog-content">
        <h2 id="dialog-title">Contact / languages</h2>
        <p>Azerbaijani (native), English (B2), and Russian (A2).</p>
        <p>My goal is AI engineering. <a class="email-link" data-email-link href="mailto:">Reveal my email</a></p>
      </div>`
  };

  function showStation(dialog, content, stationId, onClose) {
    content.innerHTML = stationContent[stationId];
    if (!dialog.open) dialog.showModal();
    onClose();
  }

  function showBonus(dialog, content, onClose) {
    content.innerHTML = `
      <p class="eyebrow">A TUCKED-AWAY NOTE</p>
      <div class="dialog-content">
        <h2 id="dialog-title">A note I left</h2>
        <p>I play Sudoku at Master's level. In our robotics project, we lost two of our three lab sessions and got most of the robot working in the last 15 minutes.</p>
        <span class="dialog-stamp">MARGIN NOTE FOUND</span>
      </div>`;
    if (!dialog.open) dialog.showModal();
    onClose();
  }

  function showCertificate(dialog, content, onClose) {
    content.innerHTML = `
      <div class="certificate">
        <p class="eyebrow">NIGHT SHIFT COMPLETE / 5 OF 5 STAMPS</p>
        <h2 id="dialog-title">The library checkout certificate</h2>
        <p class="certificate-name">Fidan Allahverdiyeva</p>
        <p>First-year Computer Engineering student at ADA University, Baku. Skills: programming, web designing, debugging, troubleshooting, and collaborating.</p>
        <p>AI, Math, and Cinema club member. Azerbaijani (native), English (B2), Russian (A2). Working toward AI engineering.</p>
        <div class="certificate-actions">
          <a class="button button-ink" href="assets/cv.pdf" download>Download my CV (PDF)</a>
          <a class="button button-outline" href="index.html">Back to the portfolio</a>
        </div>
      </div>`;
    if (!dialog.open) dialog.showModal();
    onClose();
  }

  window.LibraryUI = { showStation, showBonus, showCertificate };
})();
