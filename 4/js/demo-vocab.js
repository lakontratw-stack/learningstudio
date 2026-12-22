(function (g) {
  "use strict";
  // 可直接開檔使用的示範單字本（與 sample/demo-vocab.json 相同）
  g.LS = g.LS || {};
  g.LS.demoVocab = {
    "schema_version": "vocab-1.0",
    "set": {
      "title": "動物單字（示範）",
      "grade": "國小五年級",
      "level": "A"
    },
    "words": [
      {
        "id": "w1",
        "word": "kangaroo",
        "pos": "n.",
        "zh": "袋鼠",
        "definition": "a large Australian animal that jumps on its strong back legs and carries its baby in a pocket on its body",
        "example": "The kangaroo carried its baby in the pocket on its belly.",
        "example_zh": "袋鼠把寶寶放在肚子上的育兒袋裡。",
        "distractors": [
          {
            "word": "crocodile",
            "zh": "鱷魚",
            "definition": "a large reptile with a long body, thick skin and a big mouth full of sharp teeth that lives in rivers and lakes"
          },
          {
            "word": "ostrich",
            "zh": "鴕鳥",
            "definition": "a very large African bird with a long neck and long legs that cannot fly but can run very fast"
          },
          {
            "word": "camel",
            "zh": "駱駝",
            "definition": "a large desert animal with one or two humps on its back that can walk for many days without water"
          }
        ]
      },
      {
        "id": "w2",
        "word": "koala",
        "pos": "n.",
        "zh": "無尾熊",
        "definition": "an Australian animal with grey fur and big round ears that lives in trees and eats leaves",
        "example": "The koala has big round ears and soft grey fur.",
        "example_zh": "無尾熊有大大的圓耳朵和柔軟的灰色毛。",
        "distractors": [
          {
            "word": "panda",
            "zh": "貓熊",
            "definition": "a large black and white animal from China that eats bamboo"
          },
          {
            "word": "squirrel",
            "zh": "松鼠",
            "definition": "a small animal with a long fluffy tail that climbs trees and eats nuts"
          },
          {
            "word": "lion",
            "zh": "獅子",
            "definition": "a large wild cat from Africa; the male has long hair around its head"
          }
        ]
      },
      {
        "id": "w3",
        "word": "penguin",
        "pos": "n.",
        "zh": "企鵝",
        "definition": "a black and white bird that cannot fly, walks on ice and swims very well in cold seas",
        "example": "The penguin cannot fly, but it swims fast in the icy sea.",
        "example_zh": "企鵝不會飛，但是在冰冷的海裡游得很快。",
        "distractors": [
          {
            "word": "parrot",
            "zh": "鸚鵡",
            "definition": "a colorful bird with a strong curved beak that can learn to copy the sounds and words people say"
          },
          {
            "word": "flamingo",
            "zh": "紅鶴",
            "definition": "a tall pink bird with very long thin legs and a long curved neck that stands in shallow water to find food"
          },
          {
            "word": "duck",
            "zh": "鴨子",
            "definition": "a bird with a flat beak and wide feet that swims in ponds and rivers and can also fly in the sky"
          }
        ]
      },
      {
        "id": "w4",
        "word": "dolphin",
        "pos": "n.",
        "zh": "海豚",
        "definition": "a smart and friendly sea animal with a long nose that breathes air and likes to jump out of the water",
        "example": "The friendly dolphin jumped out of the water and played with the children.",
        "example_zh": "友善的海豚跳出水面，和孩子們一起玩。",
        "distractors": [
          {
            "word": "seahorse",
            "zh": "海馬",
            "definition": "a small sea fish with a head shaped like a horse's head that swims standing up and holds on to plants with its tail"
          },
          {
            "word": "jellyfish",
            "zh": "水母",
            "definition": "a soft sea animal with a round body you can see through and long arms that can sting"
          },
          {
            "word": "starfish",
            "zh": "海星",
            "definition": "a flat sea animal shaped like a star with five arms that lives on the sea floor"
          }
        ]
      },
      {
        "id": "w5",
        "word": "elephant",
        "pos": "n.",
        "zh": "大象",
        "definition": "a very large grey animal with big ears, a long nose called a trunk, and two long white teeth",
        "example": "The elephant picked up the water with its long trunk.",
        "example_zh": "大象用長長的鼻子把水吸起來。",
        "distractors": [
          {
            "word": "hippo",
            "zh": "河馬",
            "definition": "a large heavy animal with a very big mouth and short legs that lives in and near African rivers"
          },
          {
            "word": "rhino",
            "zh": "犀牛",
            "definition": "a large heavy animal with thick skin and one or two horns on its nose"
          },
          {
            "word": "zebra",
            "zh": "斑馬",
            "definition": "an African animal like a horse with black and white stripes all over its body"
          }
        ]
      },
      {
        "id": "w6",
        "word": "giraffe",
        "pos": "n.",
        "zh": "長頸鹿",
        "definition": "a very tall African animal with a very long neck, long legs and brown spots",
        "example": "The giraffe eats leaves from the top of tall trees with its long neck.",
        "example_zh": "長頸鹿用長長的脖子吃高樹頂端的葉子。",
        "distractors": [
          {
            "word": "zebra",
            "zh": "斑馬",
            "definition": "an African animal like a horse with black and white stripes all over its body"
          },
          {
            "word": "deer",
            "zh": "鹿",
            "definition": "an animal that runs fast and lives in forests; the male has antlers like tree branches on its head"
          },
          {
            "word": "camel",
            "zh": "駱駝",
            "definition": "a large desert animal with one or two humps on its back that can walk for many days without water"
          }
        ]
      },
      {
        "id": "w7",
        "word": "butterfly",
        "pos": "n.",
        "zh": "蝴蝶",
        "definition": "an insect with large colorful wings that flies from flower to flower",
        "example": "A caterpillar turns into a beautiful butterfly.",
        "example_zh": "毛毛蟲會變成美麗的蝴蝶。",
        "distractors": [
          {
            "word": "bee",
            "zh": "蜜蜂",
            "definition": "a flying insect that makes honey and can sting"
          },
          {
            "word": "grasshopper",
            "zh": "蚱蜢",
            "definition": "a green insect with long back legs that jumps very high"
          },
          {
            "word": "ladybug",
            "zh": "瓢蟲",
            "definition": "a small round red insect with black spots"
          }
        ]
      },
      {
        "id": "w8",
        "word": "rabbit",
        "pos": "n.",
        "zh": "兔子",
        "definition": "a small animal with long ears and soft fur that hops and likes to eat carrots",
        "example": "The rabbit hopped across the garden with its long ears up.",
        "example_zh": "兔子豎著長耳朵，跳過花園。",
        "distractors": [
          {
            "word": "squirrel",
            "zh": "松鼠",
            "definition": "a small animal with a long fluffy tail that climbs trees and eats nuts"
          },
          {
            "word": "hamster",
            "zh": "倉鼠",
            "definition": "a small animal with round cheeks that people keep as a pet in a cage"
          },
          {
            "word": "hedgehog",
            "zh": "刺蝟",
            "definition": "a small animal covered with sharp spikes that rolls itself into a ball when it is scared"
          }
        ]
      }
    ]
  };
})(typeof window !== "undefined" ? window : globalThis);
