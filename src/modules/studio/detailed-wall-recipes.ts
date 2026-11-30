import {isPremiumRaster,premiumRasterNames} from "./premium-wall-raster.ts";
import type {Pattern} from "./wall-patterns.ts";
import {textureFor} from "./wall-textures.ts";
import type {MaterialDetail} from "./material-detail.ts";
type Material="pigment"|"wash"|"stencil"|"inlay"|"relief"|"panel";
type Recipe=readonly [Material,string,string];
/** Individually authored finish and placement guidance. No new artwork IDs or
 * network assets: every entry refers to its own existing distinct composition. */
export const detailedWallRecipes={
 signaturePearl:["relief","Living room or entrance","Blend ivory limestone-inspired strata and fine carved shadows across the whole selected wall; verify a painted sample."],
 signatureChampagne:["inlay","Dining or feature wall","Lay out slender vertical metallic bands and bevel highlights; test a compatible champagne metallic glaze."],
 archLimestone:["relief","Formal living or foyer","Use carved limestone-inspired tonal highlights around broad pilasters; a physical stone finish requires a separate specification."],
 archBronze:["inlay","Dining or reception","Mark the recessed vertical reveals and apply compatible metallic glaze to the narrow highlights."],
 archVault:["relief","Living or entry","Paint continuous plaster arch shadows with a measured template; recesses are an optical illusion."],
 archTimber:["panel","TV wall or study","Use controlled vertical wood-grain brush strokes and contrasting fluted shadows; not installed timber."],
 archOnyx:["wash","Lounge or headboard","Mirror the veining across the central joint and blend translucent stone-inspired glazes."],
 archDeco:["inlay","Dining or foyer","Use a symmetric stepped profile and fine metallic highlight paint."],
 archConcrete:["relief","Living or office","Mark staggered planes and paint directional edge shadows over a fine mineral-textured base."],
 archParis:["panel","Formal living or bedroom","Align the double moulding profiles and dado line before painting; physical moulding is optional separate work."],
 atelierInk:["wash","Living or reading room","Build broad ink-inspired strokes in translucent layers and preserve the clean background."],
 atelierContour:["stencil","Study or passage","Transfer contour paths with a measured grid; use narrow contrasting brush lines."],
 atelierFold:["relief","TV feature wall","Mark the intersecting planes and paint restrained highlight and shadow gradients."],
 atelierDrape:["wash","Bedroom or lounge","Blend soft vertical folds in related pigments; avoid actual fabric or panel claims."],
 atelierInlay:["inlay","Dining or reception","Use low-tack masking and fine compatible metallic paint on a matte base."],
 atelierBrush:["pigment","Living or creative study","Lay out the overlapping painterly marks and layer pigment on a test board."],
 atelierRibbon:["inlay","Living or foyer","Trace continuous curved accents, then add fine metallic highlights."],
 atelierWeave:["stencil","Bedroom or study","Use alternating painted bands with controlled line spacing; no physical textile required."],
 sunDisc:["wash","Living room or headboard","Use a sample board for the continuous brushed mineral wash."],
 orbit:["inlay","Living or dining accent","Use a muted metallic accent against a dark matte base."],
 layeredArches:["pigment","Bedroom or reading corner","Use closely related shades and keep the arch tops unobstructed."],
 abstractLeaves:["wash","Living room or passage","Leave breathing space around the large leaf shapes."],
 eclipse:["wash","Bedroom feature wall","Keep metallic botanical motifs and painted frames clear above furniture."],
 aurora:["wash","Lounge accent","Use related tones for a continuous ribbon composition."],
 galleryArc:["inlay","Dining or foyer","Center the arc composition on the wall, not the whole room."],
 celestial:["wash","Bedroom","Paint sweeping silk-like calligraphic strokes across an uninterrupted wall."],
 flyingBirds:["wash","Living room","Allow open sky above the bird silhouettes."],
 gardenTree:["wash","Living or reading corner","Position the branching composition away from tall furniture."],
 meadowBloom:["wash","Bedroom or reading corner","Keep the large painted leaf silhouettes visible above furniture."],
 desertDunes:["wash","Bedroom or lounge","Use warm sienna and ivory pigments with fine brushed edges."],
 oceanCliffs:["wash","Living room","Layer blue-grey ink-wash tones and metallic paint edges across one uninterrupted wall."],
 citySilhouette:["pigment","Study or lounge","Use a measured arch composition with fine painted borders and clear openings."],
 floralScroll:["stencil","Dining or bedroom","Use a contrasting vine accent on one broad wall."],
 bamboo:["stencil","Living room or study","Tall vertical stems suit a narrow uninterrupted wall."],
 botanical:["wash","Bedroom or sitting room","Use subtle leaf colours and preserve open space around stems."],
 forest:["wash","Lounge","Layer muted greens and keep the lower woodland edge aligned."],
 mountain:["wash","Bedroom or living room","Keep the peak composition clear above the headboard."],
 waterflow:["wash","Reading or meditation corner","Use gentle tones and avoid abrupt colour transitions."],
 fernStencil:["stencil","Study or bedroom","Fine leaves suit a quiet accent wall rather than every surface."],
 diamonds:["inlay","Dining room","Use fine restrained linework with a contrasting matte base."],
 inset:["panel","Living or dining room","Center the double-frame composition above the skirting."],
 heritage:["stencil","Formal living or entry","Align the decorative borders with the room edges."],
 decoFan:["inlay","Dining or foyer","Use fine warm accents and consistent repeat spacing."],
 artDecoSunburst:["inlay","Living room","Keep the radial composition centered on the feature surface."],
 royalRosette:["stencil","Dining room","Keep the upper and lower rosette borders at a consistent height."],
 jaliMedallion:["stencil","Foyer or dining room","Use a light accent for legible small medallions."],
 ogee:["stencil","Bedroom or passage","Check lattice repeat scale before painting."],
 arch:["pigment","Bedroom or reading corner","Use a soft arch behind a chair or headboard."],
 split:["pigment","Hallway or children's room","Align the horizontal division with room furniture."],
 asymmetric:["pigment","Study or living room","Balance large colour fields with a restrained palette."],
 mural:["wash","Living room","Keep the painted frames and landscape together as one composition."],
 scallop:["pigment","Bedroom","Use a gentle repeating scallop and related shades."],
 steppedColourBlock:["pigment","Study or children's room","Align stepped edges to a level reference line."],
 modernRibbons:["pigment","Living or study","Use two related colours and one stronger accent."],
 offsetCircles:["pigment","Bedroom or study","Preserve the spacing between the circle forms."],
 facets:["relief","Living accent","Keep the hexagonal cluster in a clear open wall area."],
 herringbone:["panel","Dining or bedroom","Mark interlocking painted inlay shapes with a stencil and level; no installed panels."],
 grid:["panel","Study or dining","Align the square grid to the wall and use subtle tonal variation."],
 diagonal:["pigment","Study or lounge","Keep diagonal bands continuous on one wall."],
 panels:["panel","Living room","Place frames in proportion to the sofa and wall height."],
 bands:["panel","Passage or bedroom","Use narrow vertical bands to emphasize height."],
 hexGrid:["relief","Living feature wall","Use muted colour families and consistent hexagonal spacing."],
 angularWeave:["inlay","Study or dining","Use fine wirework with clear spacing, avoiding busy furniture."],
 silkBotanical:["stencil","Bedroom","Soft leaf contrast suits a calm textile-inspired wall."],
 imperialVine:["stencil","Formal dining","Use a balanced repeating vine on an uninterrupted surface."],
 indigoMedallion:["stencil","Dining or foyer","Use a saturated accent sparingly over a warm neutral base."],
 magnoliaRepeat:["stencil","Bedroom","Keep blossom repeat scale large enough to read from the doorway."],
 decoInlay:["inlay","Dining or reception","Use brass-inspired fine highlights rather than glossy whole-wall paint."],
 moroccanFiligree:["inlay","Living or foyer","Maintain fine medallion lines and a restrained accent."],
 palaceFloral:["stencil","Formal living","Use a subdued floral repeat with clear borders."],
 japaneseKamon:["stencil","Study or bedroom","Use sparse colours and consistent emblem spacing."],
 sculptFlute:["relief","Living or TV feature","Vertical highlights are an optical effect, not physical fluting."],
 sculptDiamond:["relief","Dining or living","Use soft directional contrast to retain the faceted illusion."],
 sculptReed:["relief","Passage or TV wall","Keep the narrow shadow pattern subtle to avoid visual noise."],
 sculptStone:["relief","Living room","Use natural warm greys for a painted stone relief impression."],
 sculptPrism:["relief","Living accent","Use restrained tonal facets, not competing bright shades."],
 regencyPanel:["panel","Formal living","Align the painted arches above the skirting."],
 palazzoPanel:["panel","Dining or formal living","Use tall framed fields in proportion to the wall."],
 artHotelPanel:["panel","Bedroom","Center the tall arch grouping behind the bed."],
 walnutPanel:["panel","TV wall or study","Use warm wood-inspired shades; this is paint, not wood veneer."],
 contemporaryPanel:["panel","Living room","Keep the central frame aligned with furniture."],
 grandSalon:["panel","Formal living","Use subtle moulding highlights with a calm base tone."]
} as const satisfies Partial<Record<Pattern,Recipe>>;
const originalImageRecipes:Partial<Record<Pattern,Recipe>>={eclipse:["inlay","Living or bedroom feature","Paint metallic floral highlights and open frames on a dark matte base."],arch:["pigment","TV or headboard wall","Mark a broad arch with tape and paint with two related tones."],botanical:["wash","Living or dining feature","Use muted greens and a specialist hand-painted mural finish."],facets:["inlay","Living or reception wall","Mark long intersecting lines with tape and apply thin metallic accents."]};
export function detailedWallRecipe(key:Pattern):Recipe|undefined{if(originalImageRecipes[key])return originalImageRecipes[key];if((key.startsWith("atelier")||key.startsWith("arch")||key.startsWith("signature"))&&Object.hasOwn(detailedWallRecipes,key))return (detailedWallRecipes as Partial<Record<Pattern,Recipe>>)[key];if(isPremiumRaster(key))return ["pigment","Living, bedroom or feature wall",premiumRasterNames[key]+": use an uninterrupted wall and verify the paint effect on a sample board; not physical relief."];return (detailedWallRecipes as Partial<Record<Pattern,Recipe>>)[key];}
export function wallFinishStrength(key:Pattern){const recipe=detailedWallRecipe(key);return recipe?{pigment:.016,wash:.035,stencil:.021,inlay:.013,relief:.028,panel:.022}[recipe[0]]:0;}

/** Different finish families require different texture frequency and depth.
 * Keep amplitudes small enough for realistic paint, not noisy wallpaper. */
const materialProfiles:Record<Material,MaterialDetail>={
 pigment:{grain:.012,wash:.016,ridge:0,edge:0,axis:"diagonal"},
 wash:{grain:.022,wash:.065,ridge:0,edge:0,axis:"diagonal"},
 stencil:{grain:.015,wash:.018,ridge:.006,edge:.035,axis:"vertical"},
 inlay:{grain:.009,wash:.025,ridge:.016,edge:.10,axis:"diagonal"},
 relief:{grain:.018,wash:.025,ridge:.018,edge:.15,axis:"vertical"},
 panel:{grain:.012,wash:.020,ridge:.012,edge:.11,axis:"vertical"}
};
export function wallMaterialDetail(key:Pattern):MaterialDetail|undefined{
 if(textureFor(key))return;
 const recipe=detailedWallRecipe(key);if(!recipe)return;
 const profile=materialProfiles[recipe[0]];
 if(key==="herringbone"||key==="sculptDiamond"||key==="sculptPrism")return {...profile,axis:"diagonal"};
 if(key==="split"||key==="heritage"||key==="royalRosette")return {...profile,axis:"horizontal"};
 return profile;
}
