// Generalized models. A GBIF record supplies a classification example only.
// For unresolved species names use a directly verified family record.
function visitor(name:string, archetype:string, color:string, latin:string, gbif:number,
                 rank:'species'|'family', order:string, family:string){
  return {name,archetype,color,latin,rank,order,family,url:'https://www.gbif.org/species/'+gbif};
}

export const visitors: Record<string,ReturnType<typeof visitor>> = {
  'ladybug-seven': visitor('瓢虫', 'ladybug', '#E8402A', 'Coccinella septempunctata', 4990191, 'species', 'Coleoptera', 'Coccinellidae'),
  'mantis-chinese': visitor('螳螂', 'mantis', '#6A9E4E', 'Tenodera sinensis', 5887934, 'species', 'Mantodea', 'Mantidae'),
  'spider-orb': visitor('园蛛', 'spider', '#8A6E4E', 'Araneus ventricosus', 2159950, 'species', 'Araneae', 'Araneidae'),
  'honeybee-chinese': visitor('蜜蜂', 'bee', '#B8883A', 'Apis cerana', 1341979, 'species', 'Hymenoptera', 'Apidae'),
  'dragonfly-orthetrum': visitor('蜻蜓', 'dragonfly', '#B85A5A', 'Orthetrum pruinosum', 1428699, 'species', 'Odonata', 'Libellulidae'),
  'firefly-yellow-edge': visitor('萤火虫', 'firefly', '#3A3226', 'Aquatica ficta', 7739564, 'species', 'Coleoptera', 'Lampyridae'),
  'spider-mite-red': visitor('叶螨', 'mite', '#C83A2A', 'Tetranychidae', 6057, 'family', 'Trombidiformes', 'Tetranychidae'),
  'spider-mite-two-spotted': visitor('叶螨', 'mite', '#8E9E5E', 'Tetranychus urticae', 2130185, 'species', 'Trombidiformes', 'Tetranychidae'),
  'brown-planthopper': visitor('飞虱', 'planthopper', '#6B4A2F', 'Nilaparvata lugens', 2056628, 'species', 'Hemiptera', 'Delphacidae'),
  'cotton-leafhopper': visitor('叶蝉', 'leafhopper', '#A8C686', 'Cicadellidae', 9647, 'family', 'Hemiptera', 'Cicadellidae'),
  'wheat-aphid': visitor('蚜虫', 'aphid', '#9CB86B', 'Sitobion avenae', 2073121, 'species', 'Hemiptera', 'Aphididae'),
  'cotton-aphid': visitor('蚜虫', 'aphid', '#3E5C35', 'Aphis gossypii', 9083295, 'species', 'Hemiptera', 'Aphididae'),
  'green-peach-aphid': visitor('蚜虫', 'aphid', '#7FB069', 'Myzus persicae', 2076179, 'species', 'Hemiptera', 'Aphididae'),
  'soybean-aphid': visitor('蚜虫', 'aphid', '#6B7F4F', 'Aphis glycines', 2072221, 'species', 'Hemiptera', 'Aphididae'),
  'cabbage-aphid': visitor('蚜虫', 'aphid', '#8FA876', 'Lipaphis erysimi', 2077143, 'species', 'Hemiptera', 'Aphididae'),
  'corn-aphid': visitor('蚜虫', 'aphid', '#2F3E33', 'Rhopalosiphum maidis', 2069572, 'species', 'Hemiptera', 'Aphididae'),
  'rice-green-stinkbug': visitor('蝽', 'stinkbug', '#4CAF50', 'Nezara viridula', 2078852, 'species', 'Hemiptera', 'Pentatomidae'),
  'whitefly-greenhouse': visitor('粉虱', 'whitefly', '#F0F0E8', 'Trialeurodes vaporariorum', 2012132, 'species', 'Hemiptera', 'Aleyrodidae'),
  'whitefly-bemisia': visitor('粉虱', 'whitefly', '#F5F5F0', 'Bemisia tabaci', 2012126, 'species', 'Hemiptera', 'Aleyrodidae'),
  'cicada-black': visitor('蝉', 'cicada', '#1E1E1E', 'Cryptotympana atrata', 5867671, 'species', 'Hemiptera', 'Cicadidae'),
  'melon-thrips': visitor('蓟马', 'thrips', '#2E2418', 'Thrips palmi', 1420906, 'species', 'Thysanoptera', 'Thripidae'),
  'western-flower-thrips': visitor('蓟马', 'thrips', '#6A5540', 'Frankliniella occidentalis', 8351995, 'species', 'Thysanoptera', 'Thripidae'),
  'oriental-migratory-locust': visitor('蝗虫', 'locust', '#7A8C3E', 'Acrididae', 9394, 'family', 'Orthoptera', 'Acrididae'),
  'rice-grasshopper': visitor('蝗虫', 'locust', '#6B8E23', 'Oxya chinensis', 1700917, 'species', 'Orthoptera', 'Acrididae'),
  'cotton-bollworm': visitor('蛾', 'moth', '#8A7A5A', 'Helicoverpa armigera', 8108800, 'species', 'Lepidoptera', 'Noctuidae'),
  'armyworm': visitor('蛾', 'caterpillar', '#5E5646', 'Mythimna separata', 5802396, 'species', 'Lepidoptera', 'Noctuidae'),
  'fall-armyworm': visitor('蛾', 'moth', '#6E5E4A', 'Spodoptera frugiperda', 5109855, 'species', 'Lepidoptera', 'Noctuidae'),
  'cabbage-butterfly': visitor('粉蝶', 'butterfly', '#F0EDE0', 'Pieris rapae', 1920496, 'species', 'Lepidoptera', 'Pieridae'),
  'bean-hawk-moth': visitor('蛾', 'caterpillar', '#6E9E4E', 'Clanis bilineata', 5123685, 'species', 'Lepidoptera', 'Sphingidae'),
  'citrus-longhorn': visitor('天牛', 'longhorn', '#1E1E1E', 'Anoplophora chinensis', 7987143, 'species', 'Coleoptera', 'Cerambycidae'),
  'rhinoceros-beetle': visitor('金龟子', 'beetle', '#4A2E1E', 'Trypoxylus dichotomus', 1076217, 'species', 'Coleoptera', 'Scarabaeidae'),
  'stag-beetle-dorcus': visitor('锹甲', 'stagbeetle', '#2A1E16', 'Lucanidae', 3263244, 'family', 'Coleoptera', 'Lucanidae'),
};
