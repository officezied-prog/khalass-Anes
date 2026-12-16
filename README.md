# Khalass

A browser app for designing clothes and seeing them in 3D.

تطبيق في المتصفح لتصميم الملابس ورؤيتها بشكل ثلاثي الأبعاد.

## What it does

- **25 kinds of clothes**: T-shirts (crew, V-neck, scoop, henley, polo, pocket, raglan, oversized, longline, crop, cap sleeve, boat neck, jersey, rugby), long sleeve, mock neck, muscle and tank tops, sweatshirt, hoodies (pullover, zip, quarter zip, short sleeve, cropped) and batwing. Change any part (sleeves, hood, length, neck, fit, shoulders, bottom band, pocket, zip) and the shape changes right away.
- **Exact measurements**: chest, length, shoulder and sleeve, plus optional neck width, front neck drop, armhole, sleeve opening, bottom width, band height and pocket height. The clothes are drawn at real size (11 px per cm). A body-measurement helper turns the person's chest and height into clothes measurements with room to move (ease) for slim, regular, relaxed or oversized, and suggests a size (EN 13402).
- **Sewing pattern at 1:1**: front, back, sleeve (cap fitted to the armhole), neckband, hood, cuffs, bottom band and pocket, with seam allowance, grain lines and fold marks. Save it as a PDF of A4 or Letter pages (with a 10 cm test square, page map and joining marks) or as one SVG sheet in millimetres for print shops and plotters.
- **Tech sheet (PDF)**: front and back drawings with lettered measurements, a size table XS–3XL graded from your size, fabric and print method, and where each picture and text sits (in cm from the collar and the centre).
- **Fabrics**: 32 fabrics (jersey, slub, piqué, rib, interlock, waffle, French terry, fleece, sherpa, mesh, linen, denim and more) with weight, stretch and drape. The fabric shows on the 2D design and in 3D, and the app says which print methods suit it.
- **Camera and codes**: make a QR tag that holds the exact garment; photographing it later opens the same garment. Link a shop barcode to a garment so scanning it opens that garment. On claude.ai, Claude can read a size or care label from a photo.
- **Photograph real clothes**: "Photograph real clothes" opens the camera (or the phone's camera app, or a picture file). Take the front, then the back (or skip it). The app cuts the clothes out of the background, guesses the kind (T-shirt, tank top, long sleeve, hoodie…), keeps their real colours, and puts them in 3D so you can design on them at once. The photos stay on the device.
- **New kinds of clothes from photos**: upload a front photo and a back photo of real clothes laid flat. The app removes the background, takes the shape from the photos, and builds the 3D model from them. Give the full height in cm for real-size printing. Save the shape with a name to use it again.
- **Pictures and text**: add photos or logos, move, resize, rotate, mirror, remove the background and change the colours. Text in English, Japanese, Chinese, Korean, Arabic, Persian, Hindi and more, with outline, shadow, curved text (also for Arabic) and vertical Japanese text (縦書き). Upload your own font file.
- **Font library**: 260 free fonts are built into the app (no internet needed): 153 Latin, 40 Arabic, 36 that write Persian, 9 Simplified and 2 Traditional Chinese, 16 Japanese, 18 Korean and 25 Hindi. "Browse fonts" shows them as cards with search (try graffiti, pixel, horror, kawaii), language and style filters (street, brush, hand, script, retro, pixel, gothic, horror, cute, stencil, serif, tech, calligraphy, sport, bold, clean, round), favourites, "Can write my text" and "Show my text". Letters a font does not have come from a matching font for that language. Before a print file is made, the app checks that every font is ready.
- **Exact placement**: snapping guides to the centre and the print area, one-tap placements (full front, centre chest, left chest logo, back neck, upper back, full back), sizes and positions shown in cm, arrow keys move 1 mm (Shift: 1 cm), and a lock for each layer.
- **Parts outside the clothes** stay visible with red stripes, with a warning and "Move inside" / "Shrink to fit" buttons. The print file only contains what is on the fabric.
- **Colours**: see the design on every colour at once, with a "low contrast" warning. Type a colour code and the clothes change at once: HEX (#1F2F57), RGB (31 47 87), CMYK (C100 M60 Y0 K40), Lab (L 50 a 10 b -40) or a colour name. Save your supplier's own codes (for example a Pantone number or the mill's code) with their colour, or import them from a CSV list; after that the code alone works.
- **Wrap-around prints**: tick "Wrap around to the other side" and a picture or text that goes past the side of the clothes continues on the back (or the front), row by row along the body, in 2D, 3D and the print files.
- **Colours of the app**: the "Colours" menu changes the app colour (Black, Charcoal, Navy, Ocean, Teal, Forest, Olive, Burgundy, Plum, Purple, Rose, Coffee, Sand, Slate or your own), the highlight colour (Red, Orange, Gold, Lime, Green, Turquoise, Blue, Violet, Pink or your own), light or dark, and the colour behind the clothes (white, greys, black, beige, sky blue, mint, pink, lilac or your own), also for saved pictures. Text always stays easy to read.
- **Phones**: one finger on an empty part scrolls the page, one finger on a picture or text moves it, and two fingers make it bigger or smaller and turn it. A bar at the bottom jumps to Design, Clothes, Picture, Text, Layers and 3D.
- **Check before printing**: one button checks both sides (sharpness in DPI, parts off the clothes, too big for the print area, text too small for the print method, see-through parts on dark clothes, fabric and print method that do not match, too many colours for screen printing) and offers one-click fixes. It also runs by itself before saving a print file.
- **All sizes**: see the design on every size from XS to 3XL at the same scale, choose how the design changes between sizes (same size in cm, grow with the chest, fit each print area), and save the print files for all sizes in one ZIP.
- **History**: the app keeps your last 10 versions in the browser by itself; restore one or compare it with the design on screen.
- **Text shapes**: wave, rise, flag, bulge, pinch, circle (badge) and slant, with an amount slider, for every language including Arabic and Japanese.
- **Text effects**: one-tap looks (Neon, Gold 3D, Chrome, Retro sunset, Varsity, Comic pop, Vintage worn, Ice) and a fold-open Effects box: gradient and ready-made fills, glow, second outline, 3D depth, shadow and a worn print look.
- **Labels and tags**: a "Labels" window for the small labels of the clothes, filled in from the design: brand label (neck), care label (fibres in %, washing, drying, ironing and bleach symbols drawn by the app, care words, made in), size label and hang tag (price, QR code or shop barcode). Saved at real size as print files for the label maker.
- **Order, team names and numbers, price**: an "Order" window with the customer, a list of rows (name, number, size, quantity; paste from a spreadsheet or open a CSV), team print files (one file per player at real size, plus roster.csv for the print shop), your own prices with totals, and a quote and job sheet to save.
- **My product codes**: a list of shop barcodes linked to garments, with import and export as CSV. EAN-13, EAN-8, UPC-A and UPC-E numbers are checked, and GS1 web links are read (never opened).
- **Browse fabrics**: a picture grid of all fabrics in the garment's colour, with filters (group, weight, stretch, good for my print method), search, and typical press and wash tips.
- **Ideas**: search Google Images, Pinterest, Behance or Dribbble, bring a picture back, and get quick versions of it. On claude.ai, Claude can draw a new original design in a similar style and put it on the clothes you choose.
- **Pictures from Google Images**: drag a picture from another tab onto the Ideas box or the clothes, or copy it and press "Paste picture" (on a phone, press and hold the paste box). A "free to use" filter for Google Images, a short how-to, and a "Who owns this picture?" card that offers to make your own design in the same style.
- **Mockups**: "Mockups" makes ready-to-post pictures of the clothes for Instagram (post, portrait, story), a shop (4:5) or a banner, with a studio, wall-and-floor or plain background and your brand name and price; one size or every size in a ZIP.
- **Try on**: take or choose a photo of a person, move and size the design (or the whole clothes) onto it with a finger, and let it follow the folds of the fabric; save the picture to show a customer.
- **Ready-made for an occasion**: Eid, Ramadan, birthday, wedding, graduation, team, family trip and company event designs in the Ideas tab; every text stays editable.
- **Files for the print shop (ZIP)**: in the Save menu, one ZIP with the big PDF (crop marks and placement page) and 300 DPI PNG of each side, a mockup, and a message for the print shop with the clothes, colour, fabric, method, sizes in cm and the order sizes. Send it on WhatsApp as a Document.
- **Approval for the customer**: a picture for WhatsApp with the design and its details, or a small page with "I approve" and "I want changes" buttons that open WhatsApp with a ready reply to your number.
- **Visit counter**: on the GitHub Pages link only, GoatCounter (no cookies) counts how many times the app is opened; see khalass.goatcounter.com.
- **3D preview**: turn the clothes left and right, see the front, side and back, zoom, auto-turn, and change the thickness.
- **Saving**: front and back print files at real size and 300 DPI (cut to the garment), a 3D preview picture, a front-and-back mockup, the sewing pattern, the tech sheet, a QR tag, and a project file you can open again later.
- **Big print files for the print shop**: "Big print file at real size" in the Save menu makes a PDF, PNG or TIFF at the true size in cm (150 to 600 DPI, front, back or both, optional crop marks and a "where it goes" page, mirror for transfer paper), drawn from your original pictures. Pictures are kept as you added them (no shrinking). A "Print quality" card shows each picture's DPI at its size, the biggest sharp size, and signs of blur, heavy compression or a chat-app copy. Send these files to the print shop by WhatsApp "as a document" so they are not made smaller.
- **Cut out a part of a picture**: "Cut out a part" in the Picture panel. Draw around the part (freehand, points, snap to edges, magic tap on a colour, brush to add or erase), keep or remove areas, smooth the edge. The part is made at the picture's full size with its original pixels; the rest becomes see-through. The cut stays editable, and "Whole picture again" brings the original back.
- **Sharper print**: for a picture that is too small, "Enlarge" makes it 2 to 4 times bigger with clean edges (with a before/after view), and "Sharp shapes" turns a logo or drawing into clean shapes that stay sharp at any size. The app says honestly how much real detail the picture has.
- **Colour panels**: two or three fabric colours sewn into one garment. Layouts: straight across, up and down, diagonal, V shape, curve, wave, zigzag, yoke, bottom band, three stripes, side panels, sleeves, raglan. Seam looks: none, single, double, flatlock, piping. Every panel stays at least 3 cm wide. Shown in 2D, 3D, the tech sheet, the sewing pattern (cut lines with 1 cm seam allowance) and all sizes.
- **How each part is made**: every picture or text can have its own method (DTG, screen print, DTF, sublimation, embroidery, vinyl, print and cut, transfer paper, foil, patch, rhinestones, laser, all-over print), a finish (glitter, metallic, flock, puff…) and a cut or sewn border. The preview shows the finish. "Print methods and machines" explains each method, its machines, fabrics, heat settings and the files to send to the print shop. Cut files (SVG with a CutContour line) for vinyl and print-and-cut.
- **Stickers and shapes**: 183 original stickers and decorations in 10 groups and 12 badge kits (frame plus your own words), in your colours, searchable in English, Arabic and Persian. Each can go on as printed, sticker cut, embroidered patch, rhinestones or glitter vinyl.

## How to run it

Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari). Keep the `fonts/` and `lib/` folders next to it: they hold the fonts and the libraries, so the app works without internet. If they are missing, the app loads the libraries from cdnjs and a few fonts from Google Fonts instead.

For local testing you can serve the folder:

```
python -m http.server 8765
```

Then open http://localhost:8765.

## How the code is organised

The app runs from the single file `index.html`, but it is edited in small parts in `src/` (style, page, and the script cut into about 20 files by subject, each 10–80 KB):

```
python -I tools/build.py      # src/ -> index.html (the order is in src/order.txt)
python -I tools/split.py      # index.html -> src/ (after changing index.html directly)
python -I tools/checkjs.py index.html   # syntax check
```

Change the files in `src/`, then run `build.py`; commit both.

## Honest limits

- Parts of a picture outside the clothes cannot be printed on a finished garment; they stay in the project but not in the print file.
- Shop barcodes (EAN/UPC) hold only a product number, with no measurements or fabric. They work after you link them to a garment.
- There is no live camera view inside claude.ai: "Scan" and "Photograph real clothes" open the phone camera or a file picker there. Opened from a web address (https) or from the files on your computer, the live camera works.
- The cut-out works best with the clothes on a plain floor, bed or wall in a different colour. With a busy background, move "Edge" or take the photo again.
- Size labels describe the body, not the clothes. Measurements worked out from body sizes are estimates.
- The sewing pattern is a solid first pattern, not a finished production pattern. Sew a sample first. Raglan and batwing sleeves are drawn as normal set-in sleeves, and plackets are not drawn. Always print at 100% and check the 10 cm square.
- Fabric values are typical values. Ask your supplier for exact shrinkage and stretch.
- The 3D view is a realistic shell, not a cloth simulation.
- Pantone, RAL and NCS colour books belong to their companies, so the app does not come with their colours: save each code once with its HEX, RGB or Lab value from your supplier.
- Wrap-around works best below the sleeves; across the armholes the shape of the clothes bends the design.

## Credits

- Pattern drafting method adapted from FreeSewing (MIT licence).
- Libraries in `lib/` (copies of the cdnjs files, see `lib/README.txt`): three.js r128 (MIT), JSZip 3.10.1 (MIT), jsPDF 2.5.1 (MIT), qrcode-generator 1.4.4 (MIT), jsQR 1.4.0 (Apache-2.0), html5-qrcode 2.3.8 (Apache-2.0).
- Fonts in `fonts/`: 260 families from Google Fonts and their makers, all under the SIL Open Font License or Apache 2.0. The full list with each licence is in `fonts/LICENSES.txt`. The fonts were made smaller for the web (Chinese, Japanese and Korean fonts keep the common characters); `tools/fontbuild.py` rebuilds them.

## Notes

- Creating new designs with Claude only works when the page is opened as an artifact on claude.ai. Everything else works anywhere.
- Saved kinds of clothes are kept in the browser and inside project files.
- Use pictures from the internet for ideas only. Don't print other people's logos, brands or artwork without permission.
