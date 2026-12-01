/** Reference data: every weave in the guide, and the questions that lead to them. No DOM code. */

export const GROUPS = [
  'Everyday',
  'Twill and satin',
  'Open and sheer',
  'Surface and texture',
  'Figured and compound',
  'Hand-weaving traditions',
  'Technical',
];

// [id, group, name, scanner can read it from a photo, how to recognise it]
const ROWS = [
  ['plain', 'Everyday', 'Plain weave (tabby)', true, 'Over one, under one. A tiny checkerboard that looks the same on both sides.'],
  ['rib', 'Everyday', 'Rib weave (warp rib, weft rib)', true, 'Parallel ridges. Warp rib has fine ends and thick picks, so ridges run across the cloth. Weft rib ridges run lengthwise.'],
  ['basket', 'Everyday', 'Basket weave (matt, hopsack)', true, 'Two or more threads weave as one, giving square blocks. Loose, soft and slightly lumpy.'],
  ['twill', 'Twill and satin', 'Twill weave', true, 'Diagonal lines. Right-hand and left-hand differ in slant. Broken twill and herringbone reverse direction, houndstooth is a twill check, diamond reverses both ways.'],
  ['satin', 'Twill and satin', 'Satin weave (warp-faced)', true, 'Very smooth and glossy. Long warp floats hide the crossings and no diagonal is visible.'],
  ['sateen', 'Twill and satin', 'Sateen weave (weft-faced)', true, 'Smooth with a soft sheen from weft floats. Common in cotton bed linen.'],
  ['leno', 'Open and sheer', 'Leno weave (gauze)', false, 'Warp threads twist in pairs around each weft. Open, stable mesh that does not shift.'],
  ['mock-leno', 'Open and sheer', 'Mock leno weave', false, 'Looks like leno but nothing twists. Groups of threads drawn together leave small gaps.'],
  ['doup-leno', 'Open and sheer', 'Doup leno', false, 'Leno made with a doup heddle. Secure open mesh, often used for selvages and nets.'],
  ['pile', 'Surface and texture', 'Pile weave (warp pile, weft pile)', false, 'Cut or looped yarns stand up from a flat ground cloth. Velvet, terry and corduroy.'],
  ['honeycomb', 'Surface and texture', 'Honeycomb weave (waffle)', true, 'Square cells with raised ridges and hollows, like a honeycomb. Absorbent.'],
  ['huckaback', 'Surface and texture', 'Huckaback weave', true, 'Small floats on a rough, absorbent surface. Typical for towels.'],
  ['crepe', 'Surface and texture', 'Crepe weave', false, 'Pebbly, irregular surface with no visible repeat, from twisted yarn or scattered floats.'],
  ['bedford', 'Surface and texture', 'Bedford cord weave', true, 'Lengthwise raised cords separated by fine grooves. Plain bands with floats beneath.'],
  ['pique', 'Surface and texture', 'Piqué weave (marcella)', false, 'Raised geometric shapes with a padded look, made with stuffer warps.'],
  ['dotted-swiss', 'Surface and texture', 'Dotted Swiss (clipped spot)', false, 'Small raised dots on sheer cotton. The back shows clipped thread ends.'],
  ['seersucker', 'Surface and texture', 'Seersucker (slack-tension weave)', false, 'Puckered stripes alternate with flat stripes, from slack and tight warp.'],
  ['madras', 'Surface and texture', 'Madras (check or plaid weave)', false, 'Bright yarn-dyed checks and plaids. Colours may bleed softly.'],
  ['jacquard', 'Figured and compound', 'Jacquard weave', false, 'Large figured motifs such as damask or brocade. Every thread can be controlled separately.'],
  ['dobby', 'Figured and compound', 'Dobby weave', false, 'Small geometric repeats such as dots or diamonds, woven on 8 to 32 shafts.'],
  ['double-cloth', 'Figured and compound', 'Double cloth (double weave)', false, 'Two layers woven together. Often reversible, and the layers can be separated at an open edge.'],
  ['swivel', 'Figured and compound', 'Swivel weave', false, 'Extra weft wraps around warp threads like small embroidered dots. Loose threads show on the back.'],
  ['lappet', 'Figured and compound', 'Lappet weave', false, 'Extra warp yarns shifted sideways by a lappet frame, forming embroidery-like figures.'],
  ['swivel-lappet', 'Figured and compound', 'Swivel and lappet variations (madras muslin)', false, 'Sheer cotton with figures woven in and the loose threads clipped away.'],
  ['overshot', 'Hand-weaving traditions', 'Overshot weave', false, 'Long pattern floats lie over a plain-weave ground, making blocks. Classic coverlets.'],
  ['summer-winter', 'Hand-weaving traditions', 'Summer and winter weave', false, 'Two-tone reversible blocks with a tabby thread between pattern picks.'],
  ['soumak', 'Hand-weaving traditions', 'Soumak (weft-wrapping)', false, 'Weft wraps around warps in diagonal rows, like twisted rope. Rugs and bags.'],
  ['kilim', 'Hand-weaving traditions', 'Kilim (slit tapestry)', false, 'Weft-faced flat weave. Colour areas meet with small slits. No pile.'],
  ['ikat', 'Hand-weaving traditions', 'Ikat (resist-dyed weave)', false, 'Yarn is dyed before weaving, so pattern edges look feathery and blurred.'],
  ['inkle', 'Hand-weaving traditions', 'Inkle and backstrap weaves', false, 'Narrow bands, warp-faced, so the pattern comes from warp colours and the weft is hidden.'],
  ['philippine', 'Hand-weaving traditions', 'Tapis, hablon and inabel (Philippine handloom)', false, 'Hand-woven Philippine cloths. Inabel often has supplementary-weft or optical patterns. Ask the maker or seller to confirm.'],
  ['triaxial', 'Technical', 'Triaxial weave', false, 'Three yarn sets cross at 60 degrees, leaving small hexagonal openings.'],
  ['3d', 'Technical', '3D orthogonal and interlock weaves', false, 'Thick, multi-layer fabric with straight yarns in three directions. Used in composites.'],
  ['biaxial', 'Technical', 'Biaxial and multiaxial weaves', false, 'Reinforcement fabric with yarns at 0/90 degrees or also at plus and minus 45.'],
  ['spacer', 'Technical', 'Spacer weave', false, 'Two outer layers joined by connecting yarns. Thick and springy.'],
  ['spiral', 'Technical', 'Spiral weave', false, 'Interlocked coils forming an open, flexible belt-like fabric used in industry.'],
];

// Card text per weave: [also known as, examples, how to care for it]
const INFO = {
  plain: ['Tabby weave', 'Muslin, percale, chambray, linen, organza, canvas', 'Usually easy care. Wash by the fibre, not the weave. Plain cloth creases easily, so iron while damp.'],
  rib: ['Warp rib and weft rib', 'Grosgrain, faille, ottoman, bengaline, poplin', 'Iron on the reverse so the ribs do not flatten. Avoid hot, dry heat that can dull the ridges.'],
  basket: ['Matt weave / hopsack', 'Oxford, monk\'s cloth, hopsack, panama, Aida cloth', 'Loose structure can snag and shift. Wash gently and dry flat to keep the blocks square.'],
  twill: ['Right-hand, left-hand, broken, herringbone, houndstooth, diamond', 'Denim, gabardine, chino, drill, tweed, serge', 'Hard-wearing and hides dirt. Wash inside out to protect the diagonal, and expect some shrinkage on the first wash.'],
  satin: ['Warp-faced satin', 'Charmeuse, duchess satin, crepe-back satin, lining satin', 'Long floats snag easily. Hand wash or use a delicate cycle in a mesh bag, and iron on low on the reverse.'],
  sateen: ['Weft-faced satin', 'Cotton sateen bed linen, sateen drill, polished cotton', 'Wash cool and tumble low to keep the sheen. Iron slightly damp, on the reverse.'],
  leno: ['Gauze weave', 'Gauze, mosquito net, marquisette, some curtains and bandages', 'Delicate mesh. Hand wash or use a mesh bag, and never wring. Lift gently when wet.'],
  'mock-leno': ['Imitation leno', 'Huck-style towels, some sheer curtains and shirting', 'Floats can snag. Wash inside out and avoid rough surfaces.'],
  'doup-leno': ['Cross-weave, net leno', 'Fruit nets, selvages, sheer curtains, filter cloth', 'Usually a technical or sheer cloth. Follow the label, and keep it away from hooks and zips.'],
  pile: ['Cut pile and loop pile', 'Velvet, velveteen, corduroy, terry, plush, faux fur', 'Wash inside out and dry flat. Never press the face. Steam from the back, and brush with the pile direction.'],
  honeycomb: ['Waffle weave', 'Waffle towels, bath mats, blankets, some summer shirts', 'Wash warm and tumble low. The cells hold water, so dry fully to avoid mustiness.'],
  huckaback: ['Huck, huck towelling', 'Hand towels, glass cloths, tea towels, surgical towels', 'Hot washes are fine for cotton or linen. Avoid softener, which reduces absorbency.'],
  crepe: ['Crepon, crinkle', 'Crepe de chine, georgette, moss crepe, crepon', 'Hand wash cool and do not wring. Shrinkage can pull out the crinkle, so reshape while damp.'],
  bedford: ['Bedford cord, corded weave', 'Bedford cord trousers, jackets, upholstery', 'Dry clean or wash cool. Iron on the reverse to keep the cords sharp.'],
  pique: ['Marcella, Marseilles weave', 'Polo shirts, Marcella waistcoats, bedspreads, baby wear', 'Wash cool, and do not wring or stretch when wet. Iron on the reverse to keep the texture raised.'],
  'dotted-swiss': ['Clipped spot, swiss dot', 'Dotted Swiss curtains, blouses, children\'s dresses', 'Hand wash cool and let it drip dry. Do not iron the dots flat. Press on the reverse.'],
  seersucker: ['Slack-tension weave', 'Seersucker shirts, summer suits, pyjamas, curtains', 'Wash cool and dry flat or hang up. Do not iron, since ironing flattens the puckers.'],
  madras: ['Check or plaid weave', 'Madras shirts, plaid shorts, light jackets', 'Wash cold and separately at first, because natural dyes bleed. Hang to dry.'],
  jacquard: ['Damask, brocade, tapestry', 'Damask table linen, brocade, tapestry, upholstery', 'Often dry clean only. Floats snag, so avoid rough surfaces and wash gently if the label allows.'],
  dobby: ['Small geometric weave', 'Dobby shirting, towels, pillowcases, bird\'s eye', 'Wash by the fibre. Iron on the reverse to keep the small figures crisp.'],
  'double-cloth': ['Double weave', 'Reversible blankets, quilted fabric, woven pockets', 'Wash gently and avoid pulling, because the two layers can separate at weak points. Dry flat.'],
  swivel: ['Spot weave', 'Swiss dotted muslin, curtains, shirts with woven dots', 'Hand wash. Trim loose back threads rather than pulling them. Iron on the reverse.'],
  lappet: ['Lappet figure weave', 'Fine lawn, muslin, historical dress cloth', 'Delicate. Hand wash cool and iron on the reverse, since the figures are easily crushed.'],
  'swivel-lappet': ['Madras muslin', 'Madras muslin curtains, fine blouses', 'Hand wash. The clipped figures can fray if scrubbed or tumble dried.'],
  overshot: ['Colonial coverlet weave', 'Coverlets, runners, tote bags, blankets', 'Long floats catch. Wash gently, dry flat, and keep from claws and rough surfaces.'],
  'summer-winter': ['Reversible blocks', 'Table runners, blankets, bags, scarves', 'Wash cool by the fibre and dry flat. Check that dyes do not run between the two tones.'],
  soumak: ['Weft-wrapping', 'Soumak rugs, saddlebags, wall hangings', 'Vacuum gently without a beater bar. Do not machine wash. Professional rug cleaning is safest.'],
  kilim: ['Slit tapestry weave', 'Kilim rugs, cushions, bags, wall hangings', 'Shake or vacuum lightly. Spot clean only, and dry flat out of strong sun.'],
  ikat: ['Resist-dyed weave', 'Ikat scarves, sarongs, shirts, upholstery', 'Wash cold and separately. Dye can bleed and it is part of the look. Dry out of the sun.'],
  inkle: ['Backstrap and band weaves', 'Straps, belts, guitar straps, trims, ribbons', 'Hand wash cool. Shrinkage is uneven, so dry flat under light tension.'],
  philippine: ['Tapis, hablon, inabel', 'Inabel blankets, hablon scarves, tapis wraps', 'Hand wash cold with mild soap and dry in shade. Ask the weaver about dyes and fibres.'],
  triaxial: ['Three-way weave', 'Satellite reflectors, laminates, some basket weaves', 'Technical cloth. Follow the maker\'s notes. Avoid sharp bends that crack the resin.'],
  '3d': ['3D orthogonal and interlock', 'Composite preforms, armour, aerospace parts', 'Industrial material. Store flat and dry, away from solvents.'],
  biaxial: ['Multiaxial reinforcement', 'Carbon and glass fibre fabrics, boat hulls, bike frames', 'Industrial material. Keep clean and dry, and wear gloves and a mask when cutting.'],
  spacer: ['3D mesh, spacer fabric', 'Mattress covers, shoe linings, seat covers, helmet padding', 'Wash cool and dry flat. High heat can crush the spacing yarns.'],
  spiral: ['Spiral belt weave', 'Paper machine belts, filters, conveyor belts', 'Industrial belt. Clean with the maker\'s recommended products and keep the coils free of debris.'],
};

const stripNote = (name) => name.replace(/\s*\(.*\)$/, '');

export const WEAVES = ROWS.map(([id, group, name, scannable, tell]) => {
  const [aka, examples, care] = INFO[id];
  return { id, group, name, title: stripNote(name), scannable, tell, aka, examples, care };
});

/** Guide entry for a scanner weave name such as "2/2 twill (S)" or "Warp rib (2 picks together)". */
export function catalogEntryFor(name) {
  const text = name.toLowerCase();
  const id = ['honeycomb', 'huckaback', 'bedford', 'sateen', 'satin', 'twill', 'rib', 'basket', 'plain'].find((key) => text.includes(key));
  return WEAVES.find((weave) => weave.id === id) ?? null;
}

/** Each option leads to another question (`next`) or to candidate weaves (`ids`). */
export const TREE = {
  start: {
    question: 'What stands out when you look closely?',
    options: [
      { label: 'Clear squares or diagonal lines', next: 'grid' },
      { label: 'Pile, loops or a fuzzy surface', ids: ['pile'] },
      { label: 'Open mesh with gaps', next: 'open' },
      { label: 'Puffs, ridges or raised dots', next: 'raised' },
      { label: 'Large figures or motifs', ids: ['jacquard', 'dobby', 'double-cloth', 'swivel', 'lappet'] },
      { label: 'Pattern comes from dyed yarn', ids: ['ikat', 'madras', 'seersucker'] },
      { label: 'Thick, layered or technical', ids: ['3d', 'biaxial', 'spacer', 'spiral', 'triaxial'] },
      { label: 'Hand-woven rug, band or cloth', ids: ['kilim', 'soumak', 'inkle', 'philippine', 'overshot', 'summer-winter'] },
    ],
  },
  grid: {
    question: 'Which is closest?',
    options: [
      { label: 'Tiny checkerboard, same on both sides', ids: ['plain'] },
      { label: 'Diagonal lines', ids: ['twill'] },
      { label: 'Smooth and glossy, no visible grid', ids: ['satin', 'sateen'] },
      { label: 'Parallel ridges', ids: ['rib', 'bedford'] },
      { label: 'Square blocks of two or more threads', ids: ['basket'] },
    ],
  },
  open: {
    question: 'How is the mesh made?',
    options: [
      { label: 'Fine and sheer like net', ids: ['leno'] },
      { label: 'Threads twist around each other', ids: ['leno', 'doup-leno'] },
      { label: 'Gaps without any twisting', ids: ['mock-leno', 'dotted-swiss'] },
    ],
  },
  raised: {
    question: 'What is raised?',
    options: [
      { label: 'Puckered stripes', ids: ['seersucker'] },
      { label: 'Lengthwise cords', ids: ['bedford'] },
      { label: 'Diamonds or padded shapes', ids: ['pique', 'honeycomb'] },
      { label: 'Small dots on sheer cloth', ids: ['dotted-swiss'] },
      { label: 'Rough, absorbent towel surface', ids: ['huckaback', 'honeycomb'] },
      { label: 'Pebbly, no repeat', ids: ['crepe'] },
    ],
  },
};
