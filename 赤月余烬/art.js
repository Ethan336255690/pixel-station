const Art = (() => {
  const paths = {
    chest: 'M3 2h14v2h2v13H1V4h2zM3 5v3h14V5zM3 10v5h14v-5h-5v3H8v-3z',
    crown: 'M1 4l5 4 4-7 4 7 5-4-2 10H3zM3 16h14v2H3zM10 8l-2 2 2 2 2-2z',
    armor: 'M2 3h5l3 3 3-3h5l2 6h-4v9H4V9H0zM6 8v5l4 3 4-3V8l-4 3z',
    swords:
      'M1 1h4l9 9 2-2 2 2-3 3 3 3 1-1 1 1v3h-4v-1l-3-3-3 3-2-2 2-2-9-9zM15 1h4v4l-6 6-4-4zM6 9l5 5-1 1-3-1-3 4v1H0v-4h2l3-3-1-2z',
    book: 'M1 3h6v1h2v13H7v-1H1zM11 4h2V3h6v13h-6v1h-2zM3 6v1h4V6zM3 9v1h4V9zM13 6v1h4V6zM13 9v1h4V9z',
    cup: 'M4 2h12v2h3v5h-2v2h-3v1h-2v3h3v3H5v-3h3v-3H6v-1H3V9H1V4h3zM3 6v2h2V6zM15 6v2h2V6zM7 4v4h1V4z',
    sound:
      'M1 7h4l5-5v16l-5-5H1z M12 6h2v2h1v4h-1v2h-2v-2h1V8h-1zM15 3h2v2h1v2h1v6h-1v2h-1v2h-2v-2h1v-2h1V7h-1V5h-1z',
    muted: 'M1 7h4l5-5v16l-5-5H1zM12 7l1-1 3 3 3-3 1 1-3 3 3 3-1 1-3-3-3 3-1-1 3-3z',
    full: 'M2 2h6v2H4v4H2zM12 2h6v6h-2V4h-4zM2 12h2v4h4v2H2zM16 12h2v6h-6v-2h4z',
    exit: 'M6 2h2v6H2V6h4zM12 2h2v4h4v2h-6zM2 12h6v6H6v-4H2zM12 12h6v2h-4v4h-2z',
    pause: 'M4 3h4v14H4zM12 3h4v14h-4z',
    skull: 'M5 2h10v2h2v2h1v7h-3v4h-2v-3h-2v3H9v-3H7v3H5v-4H2V6h1V4h2zM5 8v3h3V8zM12 8v3h3V8z',
    heart: 'M1 5h2V3h5v2h4V3h5v2h2v6h-2v2h-2v2h-2v2h-2v2H9v-2H7v-2H5v-2H3v-2H1zM4 6v3h2V6z',
    dash: 'M1 3h5l7 7-7 7H1l7-7zM9 3h4l7 7-7 7H9l7-7z',
    fire: 'M9 0l6 7v2l3-2v8l-4 4H6l-4-4V9l4 2V7l4-4zM10 9l-3 6 3 3 3-3z',
    blade: 'M2 1h5l9 10 2-2 2 2-4 4 3 3-2 2-3-3-3 3-2-2 2-2L2 6zM4 3v2l9 9 1-1z',
    bolt: 'M10 1h7l-6 7h6L5 20l3-9H3z',
    star: 'M10 0l2 6 6-4-4 6 6 2-6 2 4 6-6-4-2 6-2-6-6 4 4-6-6-2 6-2-4-6 6 4z',
    moon: 'M7 1h6L9 5v6l4 3h4l3-3-2 5-5 3H7l-6-6V7z',
    target:
      'M8 0h4v3h3v2h2v3h3v4h-3v3h-2v2h-3v3H8v-3H5v-2H3v-3H0V8h3V5h2V3h3zM7 5L5 7v6l2 2h6l2-2V7l-2-2zM8 8h4v4H8z',
    cross: 'M7 1h6v6h6v6h-6v6H7v-6H1V7h6z',
    gem: 'M5 2h10l5 6-10 11L0 8zM6 4 3 7h5l1-3zM4 9l5 6-1-6z'
  };
  function icon(name) {
    return '<svg aria-hidden="true" viewBox="0 0 20 20"><path fill-rule="evenodd" d="' + paths[name] + '"/></svg>';
  }
  function embers(ctx, w, h, t) {
    ctx.globalCompositeOperation = 'lighter';
    for (let n = 1; n <= 78; n++) {
      const s = 1 + (n % 3) * 0.64,
        x = (n * 371.7 + t * (6 + (n % 14)) + Math.sin(t + n) * 12) % w;
      const y = h - ((n * 117.2 + t * (12 + (n % 33))) % (h * 0.95));
      ctx.globalAlpha = (0.48 + 0.35 * Math.sin(t * 1.9 + n)) * Math.min(1, (y / h) * 2);
      ctx.fillStyle = '#f339184f';
      ctx.fillRect(x - s, y - s, s * 3, s * 3);
      ctx.fillStyle = '#ffa544';
      ctx.fillRect(x, y, s, s);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  // Each character is a palette index. Cache both normal and hit frames.
  const sprites = {};
  function sprite(name, colors, rows) {
    const map = { '.': '', k: '#0b0819', w: '#fffae7', g: '#ffbf51', r: '#f42536', d: '#8b0d2c', ...colors };
    sprites[name] = [false, true].map((flash) => {
      const c = document.createElement('canvas');
      c.width = Math.max(...rows.map((row) => row.length));
      c.height = rows.length;
      const g = c.getContext('2d');
      rows.forEach((row, y) =>
        [...row].forEach((key, x) => {
          if (!map[key]) return;
          g.fillStyle = flash && key !== 'k' ? '#fff7dc' : map[key];
          g.fillRect(x, y, 1, 1);
        })
      );
      return c;
    });
  }
  const steel = { a: '#394065', b: '#747fa9', c: '#bbcbe3', e: '#1f233f' };
  sprite('hero', steel, [
    '.........kkk.........',
    '......kkkrrdk........',
    '.....krrddkdk........',
    '....krdkkkbckk.......',
    '....kdkkbcwwcbkk.....',
    '....kkkbcbbacbbck....',
    '......kbbbaacaabk....',
    '.....kccbbbbcbbcck...',
    '.....kabkkkkkkkkk....',
    '.....kaekrrrgggwk....',
    '..kk.kabckkkeack.....',
    '.krrrkkaabbccbk......',
    'krddkrrrrgddrrdk.....',
    'kdk.kbcbbkrrdkcck....',
    'kk.kwcbaakbbakbak....',
    '..dkbaebkaacbekkk....',
    '.krdkabkkggggkkbk....',
    'kddkekkbaakaabkk.....',
    'kdkdkbccbkkbbck......',
    'kk.kkaabkk.kaabk.....',
    '...kabbck..kabcck....',
    '...kkkkkk..kkkkkk....'
  ]);
  sprite('imp', { a: '#66213c', b: '#b63a44', c: '#ff6752', e: '#381a33' }, [
    '..kk.........kk..',
    '..kck.......kck..',
    '..kbakkkkkkkabk..',
    '..kabcbbbbbbbak..',
    '.kebbbbaaaabbbek.',
    '.kaabaaaaaaabaek.',
    '.kaekkkkaakkkeak.',
    '..kkgwgkkkgwgkk..',
    '...kagkakkkgak...',
    '..kbkeewedwekbk..',
    '.kbbakaaaaakabbk.',
    'kcaekkbbrbbkkeack',
    'kkwkkeaaaaaekkwkk',
    '..k.kbakkkabk.k..',
    '....kck...kck....',
    '....kkk...kkk....'
  ]);
  sprite('bat', { a: '#53367c', b: '#9561c9', c: '#de92ff', e: '#281c4c' }, [
    '..kkkk...........kkkk..',
    '.kccbbkk.k...k.kkbbcck.',
    'kbaaaabbkkakakkbbaaaabk',
    'kaekkaabkbababkbaakkeak',
    'keekaabakeeeeekabaakeek',
    'kek.kaabkgrkrgkbaak.kek',
    'kk..kekkaeeeeeakkek..kk',
    '.....k..kbwcwbk..k.....',
    '.........kaeak.........',
    '..........kkk..........'
  ]);
  sprite('witch', { a: '#683595', b: '#b456c5', c: '#ff93ef', e: '#341c54' }, [
    '.......kk.......',
    '......kcbk......',
    '.....kcbabk.....',
    '....kbbgaabk....',
    '...kbbaaaabek...',
    '..kbakkkkkkaek..',
    '..kakcckkcckak..',
    '.kaekkckkckkebk.',
    '.kekkkeaaekkkak.',
    '..kbbbkcakbbbk..',
    'kk.kbakggkabk.kk',
    'kck.kaaccaak.kck',
    '.k.kbaaccaabk.k.',
    '...kaeabbaeak...',
    '..kbekaccaakek..',
    '..kek.aaba.kek..',
    '.kk..kaeeak..kk.',
    '.....ke..ek.....',
    '.....k....k.....'
  ]);
  sprite('brute', { a: '#7f3541', b: '#cd5640', c: '#ff9f58', e: '#44203a' }, [
    '...kk...........kk...',
    '..kgk...........kgk..',
    '..kgakk.kkkkk.kkagk..',
    '..kaggbkcbbbkbggaak..',
    '...kaabbbbabbbbaak...',
    '..kkkkaabbbaaaakkkk..',
    '.kcbakeekaaakeekabck.',
    'kcbbaakwekkkewkaabbck',
    'kbaaakaggrkrggakaaabk',
    'kaaeekkaawkwakkeeaaak',
    '.kkkbabkkaaakkbabkkk.',
    'kcbkbcbbkgkgkbbcbkbck',
    'kbakkbaabbgbbaaabkak.',
    'kaek.keaaaaaaaek.keak',
    'kgwk..kebbbbbek..kwgk',
    '.kk..kaaaakaabak..kk.',
    '.....kbakk.kkabk.....',
    '....kbbak...kabbk....',
    '....kkkkk...kkkkk....'
  ]);
  sprite('knight', { a: '#5c435e', b: '#a06e71', c: '#ffc066', e: '#35223f' }, [
    '...kk...........kk...',
    '...kgk....k....kgk...',
    '...kcgk..kgk..kgck...',
    '...kbcckkgcgkkccbk...',
    '....kaabcagaabaak....',
    '.....kabacccabak.....',
    '.....kbbbaaabbbk.....',
    '....kkekkkkkkkekk....',
    '...kckakrrkrrkakck...',
    '..kcakbakrkrkabkack..',
    '.kcbbkkabgggbakkbbck.',
    'kcbaakrkkaaakkrkaabck',
    'kaabkdbacbgcbabdkbaak',
    '.kkkakbaargraabkakkk.',
    '..kbkkkaacrccakkkbk..',
    '..kak.kbabgbabk.kak..',
    '..kwkkbbkgggkbbkkwk..',
    '...kkbaakbabkaabkk...',
    '..kdkaakkdbdkkaakdk..',
    '.krdkbbkddrddkbbkdrk.',
    '.kdkaabkdkkkdkbaakdk.',
    '.kkbcbakk...kkabcbkk.',
    '..kkkkkk.....kkkkkk..'
  ]);
  sprite('boss', { a: '#643250', b: '#a92c4e', c: '#ff744a', e: '#33172f' }, [
    '...............g...............',
    '.......g......gcg......g.......',
    '...k...cg.....cgc.....gc...k...',
    '...kb...cg..g.cgc.g..gc...bk...',
    '...kac..kcgggcgggcgggck..cak...',
    '...kabc.kaggggrrrggggak.cbak...',
    '....kabc.kbacagggacabk.cbak....',
    '.....kabckbabbbbbbbabkcbak.....',
    '..k...kkbkaakeeeeekaakbkk...k..',
    '..kc...kakkkwgkkkgwkkkak...ck..',
    '..kbcgkkbakekgkkkgkekabkkgcbk..',
    '.kbcbagbkkkaekkkkkeakkkbgabcbk.',
    'kkccbaacbkkaawkkkwaakkbcaabcckk',
    'kbaaaaaabckkakkkkakkkcbaaaaaabk',
    '.kakkekkabkaagggggaakbakkekkak.',
    '..k.bbdkkaccbbrgrbbccakkdbb.k..',
    '...kbakkkaaaargwgraaaakkkabk...',
    '..kbcck.kbbbaargraabbbk.kccbk..',
    '..kabak.kaeaaacgcaaaeak.kabak..',
    '.kewwak.ddkbbabbbabbkdd.kawwek.',
    '..kkkakdddkbagggggabkdddkakkk..',
    '...k.kdddkbakbbgbbkabkdddk.k...',
    '....kdddkbaakbbgbbkaabkdddk....',
    '...kdrdkbaakdbbcbbdkaabkdrdk...',
    '..kdddkabbkddkbbbkddkbbakdddk..',
    '..kd.kaabkdd.kaaak.ddkbaak.dk..',
    '.kk.kcbakdk..kakak..kdkabck.kk.',
    '...kkkkkkk...k.k.k...kkkkkkk...'
  ]);
  sprite('chest', { a: '#753c2c', b: '#ac5b2b', c: '#ffe28c', e: '#3f1e27' }, [
    '...kkkkkkkkkkkkk...',
    '..kccggccccggccck..',
    '.kcgabgabbbbgabagk.',
    '.kgabbgbbbbbgbbbgk.',
    '.kgaabgabbbbgabagk.',
    '.kgccggcccccggccgk.',
    '.kkkkkkgcgcgkkkkkk.',
    '.kgaaaagckcgaaaagk.',
    '.kgabbagckcgabbbgk.',
    '.kgabbbkgggkbbbagk.',
    '.kgaaaaaaaaaaaaagk.',
    '.kgcgggggggggggcgk.',
    '..kkk.........kkk..'
  ]);
  sprite('spring', { a: '#335e68', b: '#6f8d9e', c: '#89ffcf', e: '#2edda1' }, [
    '.........c.........',
    '........cwc........',
    '.......cwwcc.......',
    '......cewccce......',
    '.......ceece.......',
    '........cec........',
    '....c....c....c....',
    '.....e..cec..e.....',
    '...kaaccwccaabk....',
    '....kabeecebak.....',
    '.....kbeecebk......',
    '.....kaeceeak......',
    '..kbbaccececcbbbk..',
    '.kacceewwccceeccak.',
    '.kabbbccceebbbbbak.',
    '..kaaabbbbbbaaaak..',
    '...kkkkkkkkkkkkk...'
  ]);
  sprite('sentinel', { a: '#7d2423', b: '#ec5620', c: '#ffce71', e: '#492033' }, [
    '...kk...............kk...',
    '..kck.......k.......kck..',
    '..kck......kgk......kck..',
    '..kbgk....kgbgk....kgbk..',
    '..kbbgkkkkbaaabkkkkgbbk..',
    '...kabbcbbgggggbbcbbak...',
    '....kkaagbbcccbbgaakk....',
    '.....kkbakkbbbkkabkk.....',
    '..kgk.kakgwkkkwgkak.kgk..',
    '.kcbckkabkggkggkbakkcbck.',
    'kcbggbkakbakaakabakbggbck',
    'kbaaaabkkaggggggakkbaaaabk',
    'kakkkkaabkkbbbkkbaakkkkak',
    '.kgabkagbbkgcgkbbgakbagk.',
    'kcbabkkkabbgwgbbakkkbabck',
    'kaeakkabkabbgbbakbakkaeak',
    'kgggkkabgkkkkkkkgbakkgggk',
    'kbbbk.kabgggcgggbak.kbbbk',
    'kacbk.kbaakkgkkaabk.kbcak',
    '.kkk.kbgak.kbk.kagbk.kkk.',
    '.....kbakk..k..kkabk.....',
    '....kgcbak.....kabcgk....',
    '...kabbbbk.....kbbbbak...',
    '...kkkkkkk.....kkkkkkk...'
  ]);
  sprite('queen', { a: '#4154a1', b: '#617dda', c: '#9deaff', e: '#253160', g: '#51f5ff' }, [
    '............w............',
    '.......c...cgc...c.......',
    '.......gc..gwg..cg.......',
    '...c...kcgcbcbcgck...c...',
    '...gc..kbcbbgbbcbk..cg...',
    '...cgc..kabcccbak..cgc...',
    '....bgckcbaaaaabckcgb....',
    '.c..cbkcbkkkkkkkbckbc..c.',
    '.cg..ckgakgwkwgkagkc..gc.',
    '..gc.ckcbakgggkabckc.cg..',
    '..cgcakbcbkaakbcbkacgc..',
    '...bcgkckcbgggbckckgcb...',
    '....bckakbagwgabkakcb....',
    '...kccbakabgcgbakabcck...',
    '..kgckbkkaabbbaakkbkcgk..',
    '.kgckak.kgcaaacgk.kakcgk.',
    'kcck.k.kcbaagaabck.k.kcck',
    'kk....kcbabgcgbabck....kk',
    '.....kcbakagwgakabck.....',
    '....kcbak.kcgck.kabck....',
    '...kcbk...kagak...kbck...',
    '...ck....kcakack....kc...',
    '........kck...kck........',
    '........c.......c........'
  ]);
  // A row ends at the center pixel. Reflect the left half for the six symmetrical guardians.
  function guardian(name, colors, rows) {
    const width = Math.max(...rows.map((row) => row.length));
    sprite(
      name,
      colors,
      rows.map((row) => {
        const left = row.padStart(width, '.');
        return left + [...left.slice(0, -1)].reverse().join('');
      })
    );
  }
  guardian(
    'tree',
    { a: '#42243a', b: '#9d4930', c: '#ed9952', e: '#123a3b', l: '#2a9952', t: '#9af149', g: '#fff45a' },
    [
      '....k.......kk.',
      '...ktk..k..ktlk',
      '.k.kllkklkkllee',
      'ktkkllttltlltte',
      'kllttetlllelllk',
      '.klllelltteekkg',
      '..keekkleeekbkg',
      '.k..kcbkaabckbb',
      'kbk.kabcbabbbcb',
      'kbbkkkakkkabaka',
      '.kabbkakgwgkkbc',
      '..kaakbakkggkab',
      '.ktllekkbbaaaak',
      'ktltllkckakbbka',
      'klleekbakccbcba',
      'keekkbakbbakabk',
      '.kkkcbkkabkgkag',
      '..kcbak.kakgkwg',
      '.kcbak.kbbbakkg',
      'kbbabkkbcbabbba',
      'kakak.kabbakbcb',
      '.k.k.kbccakkabb',
      '....kbbak..kbaa',
      '...kakbk..kbbak',
      '...k.k....kkk..'
    ]
  );
  guardian('priest', { a: '#5f2b39', b: '#b05733', c: '#f1a449', e: '#2a2051', l: '#34e8e2', g: '#ffdb75' }, [
    '.....k......k',
    '....kgk....kg',
    '....kcgk..kwg',
    '....kacgkkgcg',
    '....kecagcgkl',
    '...kgcaaccgkl',
    '...kcegcccggg',
    '...kgekkeekkk',
    '...kcekwlleea',
    '.g.kgekaaklke',
    'gwgkcegkeekag',
    '.g.kkcgckgkag',
    '...kcaacgkglk',
    '..kgwcackcgkg',
    '.kcgaccaegcgc',
    'kckbaakeegagl',
    'kkgck.kegcaeg',
    '.klk..kgeebcg',
    '.gwg.kcaagcek',
    '..g.kgeagkeeg',
    '...kcekaekgcl',
    '..kck.keeekag',
    '..kk.kceek.kc',
    '....kcak...ke',
    '....kk......k'
  ]);
  guardian('crab', { a: '#173063', b: '#1b77a3', c: '#37d6d7', e: '#232048', g: '#ff9261', l: '#9cffff' }, [
    '...kk..........k',
    '..klk...k.....kg',
    '.klck..klk..kkgc',
    'kccbk.kck..klcbc',
    'klcbkkcbkkkcccab',
    'kccbccbkkbckkkab',
    'kbbbcbakkakgwgka',
    '.kbbbaakbakkgkka',
    '..kaakklccbaabbb',
    '...kkacbcbkccccc',
    '..kckabbcbakbkak',
    '.kcbkkababcakgkg',
    'kkakcckbaabkkaca',
    'k.kcbakkkebbeeee',
    '..kak.kcckakkakk',
    '..k..kcbakkkkkka',
    '....kck.kcbak..k',
    '....kk..kak.k...',
    '........kk......'
  ]);
  guardian('eagle', { a: '#38366c', b: '#566ed3', c: '#89bbff', e: '#191437', l: '#82f9ff', g: '#ffc33d' }, [
    'k...............',
    'klk..........k..',
    '.kwck.......kck.',
    '.klcck......klck',
    '..kcbck...k.kccl',
    'k.kcbcck.kckkcbc',
    'klkkcbbckkblcbcl',
    '.klccabbbkaackkk',
    '..kcbbabakkkkwgl',
    'k..kaabeakcbakag',
    'klkkccbalckcbkcg',
    '.klcbbakkcbaakcl',
    '..kcbkck.kacbklw',
    '...kkblkk.kabbkl',
    '....kak..kaeeaab',
    '....kk..kccbakab',
    '.......klckkgkac',
    '.......kk..kkkbc',
    '...........kkabk',
    '..........kckbk.',
    '..........kkck..',
    '...........kk...'
  ]);
  guardian('golem', { a: '#402442', b: '#844052', c: '#db6043', e: '#25213d', l: '#ff7327', g: '#ffd053' }, [
    '...k.......kkk',
    '..klk....kkcll',
    '..kgck..kcbbaa',
    '.kgbcakkabbeee',
    '.klccbakkkggwl',
    'kckbbabkcekrlr',
    'kcbckbbkbbalga',
    'klbbabakkaaeea',
    'kablakkcbabkeb',
    'kkceaakbbclkll',
    '.kbeekkbaalklg',
    'klckkkkeaalggw',
    'kgccbakkeaalgg',
    'kcbbaaakbbbkll',
    'kbalabekkccbaa',
    'kleaeakkkaeeee',
    'kkgekekcbakbbk',
    '..kkk.kcbakabk',
    '.....kaleeakk.',
    '.....klgabbk..',
    '....kccabbbk..',
    '....klbbeaak..',
    '....kkkkkkkk..'
  ]);
  guardian('eye', { a: '#592b91', b: '#a050d2', c: '#eb92ff', e: '#241745', l: '#ffd9ff', g: '#ff477f' }, [
    '..............c',
    '.....c.......cl',
    '.....bc.....klc',
    '.c...kcb..kkcbg',
    '.bc...kckkabbab',
    '.kcbk.kabbbbbak',
    '..kcbkkeaeekkkk',
    '...kaeaaakklwll',
    'ck..kaabklwwggg',
    'bcbbkaaklwwggrd',
    '.kbcaaklwwggddk',
    '..kcbakwllgrdkk',
    '.kbcaakcllggrdk',
    'bcbbkaakclllgrd',
    'ck..kaebkkcllgg',
    '...kceaaabkkccc',
    '..kbakkeeaeekkk',
    '.kcb..kbbkabaag',
    '.ck..kba..kkbbr',
    '..c..kc....kabk',
    '....kb......kkg',
    '....k........kr',
    '..............c'
  ]);
  sprite('heir', { a: '#481e39', b: '#71304b', c: '#c63547', e: '#20172c', f: '#fb6436' }, [
    '..........g..........',
    '.....g...gwg....g....',
    '.....wg..grg..ggg....',
    '.....gfggrrrggdgk....',
    '.....kgdggggggggkk...',
    '.....kbdbaekabbbbgk..',
    '....kgbaaeekaeaaabgk.',
    '....kabeekkkkekkkkek.',
    '....kaeeerrffwwwrrk..',
    '.....kbeeearrgdkek...',
    '....ggkaeeeaekkgk....',
    '...gcbagggggrrfrrk...',
    '..kgbabekcrrffrrabk..',
    '..kaegkkgwrgggkegkk..',
    '.kdkkkkabgbeebkgbgk..',
    '.kdkakbkkgrrgkkkkaek.',
    'kdkgkekgakgggkakkkk..',
    'kdk.kkgreakkkgrkgk...',
    'kk..kdbkgkkaekgkdk...',
    '...kdbkgak..kegak....',
    '..kkk.gbek..kgabgk...',
    '.....kgggk..kggggk...'
  ]);
  sprite('wing', { a: '#5f082d', b: '#aa0632', c: '#ff1647', f: '#ff7140' }, [
    '...................g',
    '.................gfg',
    '...............gffc.',
    '............ggffccb.',
    '.........ggfccccbb..',
    '......gggffcccbbag..',
    '....gfccccbbbaggf...',
    '..ggfccbaaggffcb....',
    '.gfcbbagffccccb.....',
    'gfcbagfccbbbaa..g...',
    'gcbgfcbaaa.ggggf....',
    'bggfcbagfffcccb.....',
    'affcagcccbbbba......',
    'bcbafcbaaa..fg......',
    'aabccbagfffcc.......',
    '..aaaafccbb.........',
    '.....cbaa...........',
    '.....ab.............'
  ]);
  const sizes = {
    heir: 3.25,
    tree: 4.7,
    priest: 5,
    crab: 4.65,
    eagle: 4.7,
    golem: 5,
    eye: 4.8,
    sentinel: 5,
    queen: 5,
    hero: 3,
    imp: 2.35,
    bat: 2,
    brute: 3,
    witch: 2.55,
    knight: 3.45,
    boss: 4.15
  };
  function actor(g, name, x, y, face, t, hit = false, moving = true, bladeColor = '#9dc8f7') {
    const img = sprites[name][0],
      s = sizes[name],
      step = Math.sin(t * (name === 'hero' ? 17 : 10));
    const float = ['bat', 'witch', 'boss', 'queen', 'eagle', 'eye', 'priest'].includes(name);
    const lift = float ? Math.round(step * 5 + 6) : Math.round(Math.abs(step) * (moving ? 4 : 1));
    const w = img.width * s,
      h = img.height * s;
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.fillStyle = '#0503119e';
    g.beginPath();
    g.ellipse(0, h * 0.39, w * 0.43, h * 0.14, 0, 0, TAU);
    g.fill();
    g.scale(face, 1);
    g.translate(0, -lift);
    if (name === 'heir') {
      const flap = Math.sin(t * 7),
        wing = sprites.wing[0];
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        g.translate(12, 6);
        g.rotate(0.13 * flap);
        g.drawImage(wing, 0, -40 - 5 * flap, 58, 54 + 4 * flap);
        g.restore();
      }
    }
    if (name === 'hero') {
      g.fillStyle = '#b71835';
      g.beginPath();
      g.moveTo(-5, 0);
      g.lineTo(-26, -3);
      g.lineTo(-44, step * 4 + 1);
      g.lineTo(-52, step * 4 - 4);
      g.lineTo(-41, step * 4 + 8);
      g.lineTo(-28, 6);
      g.lineTo(-8, 12);
      g.fill();
      g.fillStyle = '#ff4b32';
      g.fillRect(-31, -2, 16, 3);
    }
    if (name === 'bat') {
      const sy = step * 0.86 + 0.12;
      g.drawImage(img, 8, 0, 7, 10, -7, -10, 14, 20);
      g.save();
      g.scale(1, sy);
      g.drawImage(img, 0, 0, 8, 10, -23, -10, 16, 20);
      g.drawImage(img, 15, 0, 8, 10, 7, -10, 16, 20);
      g.restore();
    } else if (moving && !float) {
      const foot = Math.floor(img.height * 0.8),
        b = foot * s;
      g.drawImage(img, 0, 0, img.width, foot, -w / 2, -h / 2, w, b);
      for (let i = 0; i < 2; i++) {
        const dx = (i ? 1 : -1) * step;
        g.drawImage(
          img,
          (i * img.width) / 2,
          foot,
          img.width / 2,
          img.height - foot,
          (i * w) / 2 - w / 2 + dx * 3,
          b - h / 2 + dx * 3,
          w / 2,
          h - b
        );
      }
    } else g.drawImage(img, -w / 2, -h / 2, w, h);
    if (hit) {
      g.save();
      g.globalAlpha = s > 4 ? 0.18 : 0.7;
      g.drawImage(sprites[name][1], -w / 2, -h / 2, w, h);
      g.restore();
    }
    if (name === 'hero' || name === 'heir' || name === 'knight') {
      g.translate(17, 13);
      g.rotate(0.74 + 0.15 * step);
      g.fillStyle = '#09091d';
      g.fillRect(-5, -39, 10, 48);
      if (name === 'heir') {
        g.fillStyle = '#ff1448';
        g.fillRect(-5, -52, 10, 45);
        g.fillStyle = '#ffcf6a';
        g.fillRect(-2, -57, 4, 53);
      }
      g.fillStyle = name === 'hero' ? bladeColor : '#e95236';
      g.fillRect(-3, -38, 6, 34);
      g.fillStyle = '#fff8d9';
      g.fillRect(-3, -38, 3, 34);
      g.fillRect(-1, -41, 3, 5);
      g.fillStyle = '#ffb235';
      g.fillRect(-9, -5, 18, 4);
      g.fillRect(-3, 6, 6, 4);
    }
    g.restore();
  }
  function circle(g, p, r, fill, stroke, width = 1) {
    g.beginPath();
    g.arc(p.x, p.y, r, 0, TAU);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    }
  }
  const lights = {};
  function light(g, x, y, r, color) {
    if (!lights[color]) {
      const c = document.createElement('canvas');
      c.width = c.height = 96;
      const ctx = c.getContext('2d'),
        fade = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
      fade.addColorStop(0, color + 'cc');
      fade.addColorStop(0.32, color + '58');
      fade.addColorStop(1, color + '00');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, 96, 96);
      lights[color] = c;
    }
    g.globalCompositeOperation = 'lighter';
    g.drawImage(lights[color], x - r, y - r, r * 2, r * 2);
    g.globalCompositeOperation = 'source-over';
  }
  function label(g, text, x, y, size, color) {
    g.font = '900 ' + size + 'px "Microsoft YaHei",sans-serif';
    g.textAlign = 'center';
    g.lineWidth = 4;
    g.strokeStyle = '#100a1d';
    g.strokeText(text, x, y);
    g.fillStyle = color;
    g.fillText(text, x, y);
  }
  function sweep(g, x, y, r, a, color) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.beginPath();
    g.arc(0, 0, r, -2.6, 1.8);
    g.arc(0, 0, r * 0.8, 1.8, -2.6, true);
    g.closePath();
    g.fillStyle = color + '50';
    g.fill();
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(0, 0, r - i * 6, -2.5 + i * 0.45, 1.8 - i * 0.15);
      g.strokeStyle = [color, '#fff5b8', '#fffaef'][i];
      g.lineWidth = [6, 4, 2][i];
      g.stroke();
    }
    g.restore();
  }
  function drawEffect(g, f, p) {
    const u = 1 - f.left / f.life,
      { x, y, r, color } = f;
    g.globalAlpha = 1 - u * u;
    switch (f.kind) {
      case 'text':
        label(g, f.text, x, y - 22 - u * 42, r * (1 + 0.3 * Math.sin(Math.min(1, u * 4) * Math.PI)), color);
        break;
      case 'eclipse': {
        const radius = 60 + r * (1 - (1 - u) ** 2);
        circle(g, f, radius, '#ff12261a', color, 6);
        sweep(g, x, y, radius, u * 2, '#ff2348');
        sweep(g, x, y, radius * 0.85, u * 2 + Math.PI, '#ffbc5c');
        break;
      }
      case 'mirror':
        g.globalAlpha *= 0.52;
        actor(g, f.skin, x, y, -1, u);
        break;
      case 'parry':
        light(g, x, y, r * 1.4, color);
        circle(g, f, 7 + r * u, null, color, 3 * (1 - u));
        glyph(g, 'star', x, y, r * (1.4 - u), '#f0ffff');
        break;
      case 'spark':
        g.fillStyle = color;
        g.fillRect(x + f.vx * u * 0.45, y + f.vy * u * 0.45 + 30 * u * u, r, r);
        if (r > 4) light(g, x + f.vx * u * 0.45, y + f.vy * u * 0.45 + 30 * u * u, 14, color);
        break;
      case 'ring': {
        const radius = r * (1 - (1 - u) ** 3);
        if (r < 600) {
          g.globalAlpha *= f.chain ? 0.24 : 0.54;
          light(g, x, y, r, color);
          g.globalAlpha = (1 - u * u) * (f.chain ? 0.68 : 1);
        }
        circle(g, f, radius, color + '18', color, f.chain ? 4 : 3 + (1 - u) * 9);
        if (!f.chain) circle(g, f, radius * 0.92, null, '#fff1cc', 2);
        break;
      }
      case 'soul': {
        const pos = { x: x + (p.x - x) * u * u, y: y + (p.y - y) * u * u - 38 * Math.sin(u * Math.PI) };
        light(g, pos.x, pos.y, 19, '#1dcfea');
        circle(g, pos, 4, '#85fcff');
        break;
      }
      case 'ghost':
        g.globalAlpha *= 0.41;
        actor(g, f.heir ? 'heir' : 'hero', x, y, f.face, 0, true);
        break;
      case 'slash':
        sweep(g, x, y, r * (0.66 + 0.34 * Math.sin(u * 2)), f.a + u * 2 - 1, color);
        break;
      case 'bolt':
        g.beginPath();
        g.moveTo(x, y);
        for (let i = 1; i < 10; i++)
          g.lineTo(
            x + ((f.tx - x) * i) / 10 + Math.random() * 21 - 10,
            y + ((f.ty - y) * i) / 10 + Math.random() * 21 - 10
          );
        g.lineTo(f.tx, f.ty);
        g.lineWidth = 8;
        g.strokeStyle = '#5986ff80';
        g.stroke();
        g.lineWidth = 4;
        g.strokeStyle = color;
        g.stroke();
        g.lineWidth = 1.5;
        g.strokeStyle = '#fff';
        g.stroke();
        break;
    }
    g.globalAlpha = 1;
  }
  const shapes = Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, new Path2D(v)]));
  function glyph(g, icon, x, y, size, color) {
    g.save();
    g.translate(x - size / 2, y - size / 2);
    g.scale(size / 20, size / 20);
    g.fillStyle = color;
    g.fill(shapes[icon], 'evenodd');
    g.restore();
  }
  function landmarks(g, run) {
    const { room, w, h, t } = run;
    const bob = 4 * Math.sin(t * 4);
    if (!run.stageClear && !run.boss)
      for (const target of run.exits) {
        const { x, y, dx, dy } = run.door(target);
        if (dy === -1 && !room.cleared) continue;
        const [name, icon, tint] = roomTypes[target.type];
        const color = target.cleared ? '#91aeb8' : tint;
        g.save();
        g.translate(x - dx * 4, y - dy * 6);
        g.rotate(Math.atan2(dy, dx));
        if (room.cleared) light(g, 0, 0, 74, color);
        g.globalAlpha = room.cleared ? 1 : 0.55;
        g.fillStyle = '#0a0b1cee';
        g.fillRect(-20, -45, 44, 90);
        g.fillStyle = color;
        for (let i of [-1, 1]) {
          g.fillRect(-24, 40 * i - 3, 50, 6);
          g.fillRect(-15, 31 * i - 2, 32, 4);
          g.fillRect(-27, 40 * i - 6, 9, 12);
        }
        if (room.cleared) glyph(g, 'dash', bob, 0, 37, color);
        else {
          g.fillRect(-6, -28, 5, 56);
          g.fillRect(5, -28, 5, 56);
        }
        g.restore();
        if (room.cleared) {
          const lx = x - dx * 65,
            ly = y - dy * 49;
          g.fillStyle = '#090717e8';
          g.fillRect(lx - 40, ly - 15, 80, 30);
          glyph(g, icon, lx - 24, ly, 20, color);
          label(g, target.cleared ? '已清' : name, lx + 11, ly + 7, 17, color);
        }
      }
    if (room.type === 'chest' || room.type === 'spring') {
      const x = w / 2,
        y = h / 2;
      const [name, , tint] = roomTypes[room.type];
      const color = room.cleared ? '#63657b' : tint;
      if (!room.cleared) light(g, x, y, 122, tint);
      circle(g, { x, y }, 55, '#080719db', color, 3);
      circle(g, { x, y }, 64, null, color, 1);
      const image = sprites[room.type][0];
      g.globalAlpha = room.cleared ? 0.48 : 1;
      g.drawImage(image, x - image.width * 2, y - image.height * 2 + bob, image.width * 4, image.height * 4);
      g.globalAlpha = 1;
      if (!room.cleared) label(g, '靠近' + name, x, y + 96, 22, color);
    }
    for (const { x, y, item } of run.drops) {
      const beam = g.createLinearGradient(x, y, x, y - 103);
      beam.addColorStop(0, item.color);
      beam.addColorStop(1, item.color + '00');
      g.fillStyle = beam;
      g.fillRect(x - 6, y - 103, 12, 103);
      light(g, x, y, 68, item.color);
      circle(g, { x, y: y - 13 + bob }, 21, '#150d23', item.color, 2);
      glyph(g, item.icon, x, y - 13 + bob, 27, item.color);
      label(g, item.name, clamp(x, 70, w - 70), y + 28, 17, item.color);
    }
  }
  function draw(g, run) {
    const { p, mobs, t, w, h, shake } = run;
    g.save();
    g.scale(g.canvas.width / w, g.canvas.height / h);
    g.imageSmoothingEnabled = false;
    g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    const floor = run.theme.floor;
    const flame =
      floor === 'arena'
        ? '#e33613'
        : floor === 'frost'
          ? '#2a72d9'
          : floor === 'abyss'
            ? '#9523ba'
            : run.theme.color;
    for (const u of floor === 'arena'
      ? [0.242, 0.499, 0.752]
      : ['frost', 'abyss'].includes(floor)
        ? [0.25, 0.75]
        : [0.058, 0.942]) {
      light(g, (w < h ? 0.942 : u) * w, (w < h ? u : 0.058) * h, 68 + Math.sin(t * 13 + u * 31) * 7, flame);
      light(g, (w < h ? 0.063 : u) * w, (w < h ? u : 0.937) * h, 72 + Math.sin(t * 11 + u * 23) * 9, flame);
    }
    landmarks(g, run);
    const mode = run.endless;
    if (mode) {
      for (const m of mode.meteors) {
        const u = m.left / 0.48;
        circle(g, m, 137, '#ffb52019', '#ffca66', 2);
        const x = m.x + u * 175,
          y = m.y - u * 370;
        light(g, x, y, 48, '#ff941f');
        glyph(g, 'star', x, y, 32, '#ffec94');
        g.fillStyle = '#ff943d75';
        g.beginPath();
        g.moveTo(x - 10, y - 6);
        g.lineTo(x + 45, y - 100);
        g.lineTo(x + 10, y + 4);
        g.fill();
      }
      for (const lord of mobs)
        if (lord.guards)
          for (const guard of lord.guards) {
            if (guard.hp <= 0) continue;
            g.beginPath();
            g.moveTo(lord.x, lord.y);
            g.lineTo(guard.x, guard.y);
            g.lineWidth = 6;
            g.strokeStyle = '#c9145790';
            g.stroke();
            g.lineWidth = 2;
            g.strokeStyle = '#ffda7d';
            g.stroke();
            circle(g, guard, 40, '#ff153b27', '#ffbe64', 2);
          }
    }
    for (const z of run.zones) {
      circle(g, z, z.r, '#f2194533', '#ff394f', 2);
      circle(g, z, z.r * (1 - z.left / 1.15), '#ff2a4555');
    }
    for (const b of run.bolts) {
      const tint =
        b.kind === 'spirit'
          ? '#b99bff'
          : b.kind === 'storm'
            ? '#ffca29'
            : b.kind === 'echo'
              ? '#d383ff'
              : b.blocks
                ? '#2fe8ff'
                : '#ff772e';
      light(g, b.x, b.y, b.kind === 'blade' ? 30 : 42, tint);
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.a);
      g.fillStyle = tint + '59';
      g.beginPath();
      g.moveTo(b.kind === 'blade' ? -66 : -102, 0);
      g.lineTo(0, -6);
      g.lineTo(0, 6);
      g.fill();
      g.fillStyle = tint;
      g.fillRect(-29, -4, 33, 8);
      g.fillStyle = '#fffabb';
      g.fillRect(-18, -2, 26, 4);
      g.fillRect(-15, -7, 3, 14);
      if (b.kind === 'echo') glyph(g, 'star', 4, 0, 20, '#ffedff');
      if (b.kind === 'storm') {
        g.fillStyle = tint;
        g.fillRect(-26, -8, 4, 16);
        g.fillRect(-34, -2, 9, 4);
      }
      g.restore();
    }
    for (const e of mobs) {
      // Show the silhouette before the targeting window opens, even with instant late-game kills.
      if (e.age < 0.4) {
        circle(g, e, e.r * 1.4, '#fd143b22', e.color, 1.8);
        g.globalAlpha = Math.min(1, 0.15 + e.age * 3.1);
      }
      if (e.charge > 0.35) {
        const end = offset(e, e.aim, 308);
        g.beginPath();
        g.moveTo(e.x, e.y);
        g.lineTo(end.x, end.y);
        g.strokeStyle = '#ff254449';
        g.lineWidth = e.r * 2;
        g.stroke();
        g.strokeStyle = '#ff5944';
        g.lineWidth = 2;
        g.stroke();
      }
      const skin = e.type === 'boss' ? e.form.skin : e.type;
      const size = sizes[skin] * sprites[skin][0].height;
      if (e.type === 'boss' || e.type === 'knight') light(g, e.x, e.y, size, e.form?.color ?? run.theme.color);
      if (e.freeze > 0) circle(g, e, e.r * 1.3, '#36e7ff44', '#a4ffff', 2);
      if (Math.hypot(e.pushX, e.pushY) > 110) {
        g.fillStyle = '#ffaf666e';
        for (const j of [-1, 0, 1])
          g.fillRect(e.x - e.pushX * 0.023, e.y - e.pushY * 0.023 + j * 8, -e.pushX * 0.046, 3);
      }
      actor(g, skin, e.x, e.y, p.x >= e.x ? 1 : -1, t + e.phase, e.hit > 0, e.freeze <= 0);
      g.globalAlpha = 1;
      if (e.hp > 0 && e.hp < e.max && e !== run.boss) {
        g.fillStyle = '#150816';
        g.fillRect(e.x - e.r, e.y - size * 0.63, e.r * 2, 5);
        g.fillStyle = '#ff5e54';
        g.fillRect(e.x - e.r, e.y - size * 0.63, (e.r * 2 * e.hp) / e.max, 3);
      }
    }
    if (p.inv > 0) circle(g, p, 39, '#ffeba317', '#ffdc96a9', 2);
    light(g, p.x, p.y, 86 + Math.sin(t * 5) * 6, '#af4b28');
    for (const b of run.blades) {
      light(g, b.x, b.y, 45, b.ice ? '#299aff' : '#a550ff');
      sweep(g, b.x, b.y, 20, b.a, b.ice ? '#7aefff' : '#c286ff');
    }
    for (const f of run.fx) drawEffect(g, f, p);
    if (mode) {
      for (const spirit of mode.sprites) {
        light(g, spirit.x, spirit.y, 31, '#9544ff');
        glyph(g, 'blade', spirit.x, spirit.y, 28, '#eadaff');
      }
      if (run.skills.ward && mode.ward <= 0) circle(g, p, 50, '#64dbff21', '#97fbff', 2.5);
      if (mode.awakened) {
        light(g, p.x, p.y, 97, '#ef1135');
        circle(g, p, 46, null, '#4b031d', 4);
        g.beginPath();
        g.arc(p.x, p.y, 46, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - Math.max(0, mode.moonCD) / 6));
        g.strokeStyle = '#ffcd66';
        g.lineWidth = 3;
        g.stroke();
        for (let i = 0; i < 3; i++) {
          const d = offset(p, t * 2.5 + (i * TAU) / 3, 46);
          glyph(g, 'star', d.x, d.y, 10, '#fff2aa');
        }
      }
    }
    actor(g, mode?.awakened ? 'heir' : 'hero', p.x, p.y, p.face, t, false, p.moving, run.gear[0]?.color);
    g.fillStyle = '#10071d';
    g.fillRect(p.x - 23, p.y + 37, 46, 6);
    g.fillStyle = '#83ff92';
    g.fillRect(p.x - 22, p.y + 38, (44 * p.hp) / p.max, 4);
    for (const b of run.shots) {
      if (run.boss?.form.skin === 'queen') {
        light(g, b.x, b.y, 32, '#2a88ff');
        glyph(g, 'star', b.x, b.y, 26, '#8efbff');
        circle(g, b, 4, '#fff');
        continue;
      }
      light(g, b.x, b.y, 27, '#eb0531');
      circle(g, b, 14, '#ff005c66');
      circle(g, b, 8, '#ff155c', '#ffb0a8', 2);
      circle(g, b, 4, '#fff5e8');
    }
    if (run.flash > 0) {
      const glow = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.62);
      glow.addColorStop(0, 'transparent');
      glow.addColorStop(1, '#ff1435');
      g.fillStyle = glow;
      g.globalAlpha = run.flash;
      g.fillRect(0, 0, w, h);
      g.globalAlpha = 1;
    }
    if (run.combo >= 5) {
      const x = w - 86,
        y = h * 0.34;
      label(g, run.combo + ' 连斩', x, y, run.combo >= 50 ? 26 : 21, '#ffbd62');
      g.fillStyle = '#ff7435';
      g.fillRect(x - 45, y + 9, (90 * run.streak) / 2.25, 3);
    }
    if (run.deflectTime > 0 && run.deflectChain >= 3) {
      g.globalAlpha = Math.min(1, run.deflectTime * 3);
      label(g, '破弹 × ' + run.deflectChain, w - 86, h * 0.34 + 38, 20, '#75fcff');
      g.globalAlpha = 1;
    }
    for (let i = 0; i < run.lootLog.length; i++) {
      const note = run.lootLog[i];
      const y = Math.min(h * 0.71, h - 200) + i * 25;
      const overlaps = Math.abs(p.x - w / 2) < 200 && Math.abs(p.y - y) < 60;
      g.globalAlpha = Math.min(overlaps ? 0.25 : 1, note.left * 2);
      label(g, note.text, w / 2, y, 19, note.color);
    }
    g.globalAlpha = 1;
    if (mode) {
      if (mode.noticeTime > 0) {
        g.globalAlpha = Math.min(1, mode.noticeTime * 2);
        label(g, mode.notice, w / 2, h * 0.235, 24, '#ffc379');
      } else if (mode.nextBoss <= 3) {
        label(g, mode.upcoming.boss + ' · ' + Math.ceil(mode.nextBoss), w / 2, h * 0.235, 26, '#ffac79');
      }
    } else if (run.banner > 0) {
      const overlaps = Math.abs(p.x - w / 2) < 205 && Math.abs(p.y - h * 0.29) < 66;
      g.globalAlpha = Math.min(overlaps ? 0.22 : 1, run.banner * 2);
      label(
        g,
        run.boss ? run.theme.boss + '降临' : run.theme.name + '  ·  ' + roomTypes[run.room.type][0] + '房',
        w / 2,
        h * 0.29,
        32,
        '#ffbc83'
      );
    }
    g.restore();
  }
  return { icon, embers, draw };
})();
