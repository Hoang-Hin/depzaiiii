// Percentages are measured from the full 1774 × 887 terrain image.
export const CITY_COORDINATES = {
  '高雄': { x: 22, y: 55, labelSide: 'left' },
  '臺南': { x: 30, y: 42, labelSide: 'right' },
  '臺中': { x: 51.5, y: 27, labelSide: 'right' },
  '臺北': { x: 84, y: 15.5, labelSide: 'left' },
};

const SECONDARY_COORDINATES = [
  { x: 13, y: 73 }, { x: 66, y: 55 }, { x: 77, y: 36 },
];
const TERRAIN = new URL('./assets/editorial/taiwan-terrain.png', import.meta.url).href;

function position({ x, y }) {
  return '--beacon-x:' + x + '%;--beacon-y:' + y + '%';
}

export function mountTerrainMap(host, cities, imageFor, language) {
  const zh = language === 'zh-Hant';
  const copy = zh
    ? { title: '風味環島', description: '選擇地圖上的城市，探索當地夜市與推薦餐點。', action: '探索推薦餐點', menu: '菜單' }
    : { title: 'Hành trình qua đảo', description: 'Chọn một thành phố để khám phá chợ đêm và món ăn gợi ý.', action: 'Xem món gợi ý', menu: 'Thực đơn' };
  const ordered = Object.keys(CITY_COORDINATES).map(key => cities.find(city => city[1] === key));
  const section = document.createElement('section');
  section.id = 'field-map';
  section.className = 'terrain-map';
  section.setAttribute('aria-labelledby', 'terrain-title');
  section.innerHTML = `
    <header class="terrain-heading">
      <span>02 / A TASTE OF PLACE</span>
      <h3 id="terrain-title">${copy.title}</h3>
      <p>${copy.description}</p>
    </header>
    <div class="terrain-stage">
      <img class="terrain-image" src="${TERRAIN}" width="1774" height="887" alt="" loading="lazy" decoding="async">
      <img class="terrain-image terrain-light-pass" src="${TERRAIN}" width="1774" height="887" alt="" aria-hidden="true" loading="lazy" decoding="async">
      ${SECONDARY_COORDINATES.map(point => `<span class="terrain-secondary" style="${position(point)}" aria-hidden="true"></span>`).join('')}
      ${ordered.map((city, index) => {
        const point = CITY_COORDINATES[city[1]];
        return `<button type="button" class="terrain-beacon" data-beacon="${index}" data-side="${point.labelSide}" style="${position(point)}" aria-pressed="false" aria-controls="terrain-popover">
          <span class="terrain-base" aria-hidden="true"></span><span class="terrain-stalk" aria-hidden="true"></span>
          <span class="terrain-label">${city[2]}</span>
        </button>`;
      }).join('')}
      <div class="terrain-popover" id="terrain-popover"></div>
    </div>
    <div class="terrain-hud">
      <div class="terrain-geography">
        <strong>TAIWAN / 臺灣</strong>
        <span>23°30′ N / 121°00′ E</span>
        <div class="terrain-scale" aria-hidden="true"><span>0</span><span>20</span><span>50 km</span></div>
      </div>
      <a class="terrain-menu-link" href="#menu">03 / 04 <span aria-hidden="true">—</span> ${copy.menu}</a>
    </div>`;
  host.replaceWith(section);

  const popover = section.querySelector('.terrain-popover');
  const stage = section.querySelector('.terrain-stage');
  const heading = section.querySelector('.terrain-heading');
  const headingText = [...heading.children];
  const beacons = Array.from(section.querySelectorAll('.terrain-beacon'));
  const labels = beacons.map(button => button.querySelector('.terrain-label'));
  let selected = -1;

  function placeCard() {
    const card = popover.querySelector('.terrain-card');
    const width = stage.clientWidth;
    if (!card || !width) return;

    const gap = 12;
    const stageRect = stage.getBoundingClientRect();
    const scale = stageRect.width / width;
    const localBox = element => {
      const rect = element.getBoundingClientRect();
      return {
        left: (rect.left - stageRect.left) / scale,
        right: (rect.right - stageRect.left) / scale,
        top: (rect.top - stageRect.top) / scale,
        bottom: (rect.bottom - stageRect.top) / scale,
      };
    };
    const pin = localBox(beacons[selected].querySelector('.terrain-base'));
    const x = (pin.left + pin.right) / 2;
    const y = (pin.top + pin.bottom) / 2;
    const cardWidth = card.offsetWidth;
    const cardHeight = card.offsetHeight;
    const idealLeft = x - cardWidth / 2;
    const idealTop = localBox(beacons[selected].querySelector('.terrain-stalk')).top - cardHeight - gap;
    const minTop = gap - stage.offsetTop;
    const maxTop = y - cardHeight - gap;
    const titleBoxes = headingText.map(element => {
      const box = localBox(element);
      // The heading has its own entrance animation. Reserve its full travel.
      return { ...box, top: box.top - 20, bottom: box.bottom + 20 };
    });
    const obstacles = [...beacons.map(localBox), ...labels.map(localBox), ...titleBoxes];
    const lefts = [idealLeft, ...obstacles.flatMap(box => [box.left - cardWidth - gap, box.right + gap])];
    const tops = [idealTop, minTop, ...obstacles.flatMap(box => [box.top - cardHeight - gap, box.bottom + gap])];
    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
    let position = { left: clamp(idealLeft, gap, width - cardWidth - gap), top: Math.min(idealTop, maxTop) };
    let best = Infinity;

    for (const candidateX of lefts) {
      const left = clamp(candidateX, gap, width - cardWidth - gap);
      for (const candidateY of tops) {
        const top = clamp(candidateY, Math.min(minTop, maxTop), maxTop);
        const overlaps = obstacles.some(box =>
          left < box.right + gap - .1 && left + cardWidth > box.left - gap + .1
          && top < box.bottom + gap - .1 && top + cardHeight > box.top - gap + .1);
        const distance = Math.hypot((left - idealLeft) * 2, top - idealTop);
        if (!overlaps && distance < best) {
          position = { left, top };
          best = distance;
        }
      }
    }
    popover.style.setProperty('--card-left', position.left + 'px');
    popover.style.setProperty('--card-top', position.top + 'px');
  }

  function show(index) {
    if (selected === index) return;
    selected = index;
    const city = ordered[index];
    popover.style.cssText = position(CITY_COORDINATES[city[1]]);
    beacons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    popover.innerHTML = `<span class="terrain-beam" aria-hidden="true"></span>
      <button type="button" class="terrain-card" data-open="${city[5]}" aria-label="${copy.action} — ${city[2]}">
        <img src="${imageFor(city[5])}" alt="">
        <span class="terrain-card-copy"><strong>${city[2]}</strong><span>${city[3]}</span></span>
        <span class="terrain-card-arrow" aria-hidden="true">↗</span>
      </button>`;
    placeCard();
  }

  beacons.forEach((button, index) => button.addEventListener('click', () => show(index)));
  show(ordered.findIndex(city => city[1] === '臺北'));
  const observer = new ResizeObserver(placeCard);
  [stage, heading, ...headingText, ...labels].forEach(element => observer.observe(element));
  return () => observer.disconnect();
}

