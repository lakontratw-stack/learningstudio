(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 英文小書第 19–26 本（2026-12-24）。寫法見 js/tots-books.js。
  if (!L.TotsBooks) return;
  const { book, art } = L.TotsBooks;
  const TREE = ["deciduous-tree", -2.45, -0.55, 1.95, { sway: 0.012 }],
    PINE = ["evergreen-tree", 2.45, -0.5, 1.8, { sway: 0.012 }];

  // ---------- 19 小動物 ----------
  book("w19", "Snail's House", "蝸牛的家", { bg: "#3f7f41", fg: "#ffe9b0", deco: "rain", items: [["mushroom", 250, 490, 290], ["snail", 150, 494, 120], ["butterfly", 404, 316, 100]] }, [
    ["rain", ["It's raining! It's raining!", "Butterfly has no house."], [["butterfly", 0.2, 0.5, 0.95, { y: 0.45, bob: 0.08, say: "Where can I go?" }], ["tulip", -1.8, 0.4, 0.8, { sway: 0.05 }], PINE]],
    ["rain", ["Bee has no house here.", "Ladybug has no house here."], [["honeybee", -1, 0.55, 0.85, { y: 0.5, bob: 0.08, say: "Buzz! I'm cold!" }], ["lady-beetle", 0.95, 0.8, 0.85, { say: "I'm cold, too!" }], TREE]],
    ["rain", ["Look at Snail! Snail has a house.", "Snail is not cold."], [["snail", 0, 0.75, 1.35, { say: "I have a house!" }], ["butterfly", -1.75, 0.3, 0.65, { y: 0.8, bob: 0.08, say: "Can I come in?" }], ["honeybee", 1.7, 0.3, 0.6, { y: 0.9, bob: 0.08, say: "Can I come in, too?" }]]],
    ["rain", ["Can we come in, Snail?", "I'm sorry. My house is too small."], [["snail", 0.9, 0.7, 1.15, { say: "I'm sorry!" }], ["lady-beetle", -0.75, 0.85, 0.6, { say: "Oh..." }], ["butterfly", -1.6, 0.4, 0.7, { y: 0.5, bob: 0.06, say: "Oh..." }], ["honeybee", -0.35, 0.3, 0.6, { y: 1.05, bob: 0.06, say: "Oh..." }]]],
    ["rain", ["Come with me, says Snail.", "I'm slow. But I can see a big, big mushroom!"], [["snail", -1.5, 0.75, 0.95, { flip: 1, say: "Come with me!" }], ["mushroom", 1.25, 0.2, 1.95, { say: "Come in!" }], ["lady-beetle", -2.35, 0.85, 0.5]]],
    ["rain", ["Now the mushroom is a house.", "A good house for four!"], [["mushroom", 0, 0.2, 2.1, { say: "Hello, everyone!" }], ["snail", -0.55, 0.7, 0.62, { say: "One!" }], ["lady-beetle", 0.02, 0.82, 0.4, { say: "Two!" }], ["honeybee", 0.5, 0.75, 0.42, { say: "Three!" }], ["butterfly", 1.02, 0.7, 0.46, { say: "Four!" }]]],
    ["rain", ["Ribbit! Can I come in, too?", "Oh, no! It's a big, big frog!"], [["mushroom", -1.1, 0.1, 1.8], ["frog", 1.05, 0.65, 1.5, { say: "Ribbit! Hello!" }], ["snail", -1.45, 0.7, 0.55, { say: "Oh, no!" }], ["lady-beetle", -0.95, 0.85, 0.36, { say: "Oh, no!" }], ["butterfly", -0.55, 0.7, 0.42, { say: "Oh, no!" }]]],
  ], [
    ["Who has a small house?", [["Snail has a small house.", ["one", { w: "snail" }]], ["That's a bee.", ["one", { w: "bee" }]], ["That's an ant.", ["one", { w: "ant" }]]]],
    ["What is the big house?", [["It's a mushroom!", ["one", { w: "mushroom" }]], ["That's a flower.", ["one", { w: "flower" }]], ["That's a box.", ["open", { w: "box", on: 0 }]]]],
    ["Ribbit! Who is it?", [["It's a big frog!", ["one", { w: "frog" }]], ["That's a turtle.", ["one", { w: "turtle" }]], ["That's a spider.", ["one", { w: "spider" }]]]],
  ]);

  // ---------- 20 氣球飛走了 ----------
  book("w20", "The Red Balloon", "紅氣球", { bg: "#cfe8f2", fg: "#c4573c", deco: "dot", items: [["長頸氣球", 300, 496, 336], ["who:小羽:happy:up,up", 112, 496, 180]] }, [
    ["grass", ["The girl has a red balloon.", "She is happy."], [["who:小羽:happy:up,down", -0.4, 0.7, 1.6, { say: "I have a red balloon!" }], ["#balloon-red", -0.85, 0.72, 0.85, { y: 1.35, on: 1, bob: 0.04, say: "Hello!" }], PINE]],
    ["grass", ["Whoosh! Here comes the wind.", "Up, up, up!"], [["#balloon-red", 0.9, 0, 0.8, { y: 1.55, on: 1, bob: 0.12, say: "Bye-bye!" }], ["who:小羽:shock:up,up", -0.7, 0.7, 1.5, { say: "Stop! My balloon!" }], ["leaf-fluttering-in-wind", 2, 0.3, 0.6, { y: 0.7, bob: 0.1, say: "Whoosh!" }]]],
    ["grass", ["Dog can run and jump.", "But the balloon is up, up, up."], [["dog", 0.2, 0.65, 1.2, { y: 0.4, on: 1, bob: 0.1, speed: 4, say: "Woof! I can't get it!" }], ["#balloon-red", 1.5, -0.2, 0.7, { y: 1.75, on: 1, bob: 0.1, say: "Up, up, up!" }], ["who:小羽:sad", -1.5, 0.6, 1.4, { say: "Oh, no..." }]]],
    ["grass", ["Monkey can climb the tree.", "But the balloon is up, up, up."], [["deciduous-tree", -0.5, 0, 2], ["monkey-face", -0.5, 0.2, 0.65, { y: 1.2, on: 1, say: "I can't get it!" }], ["#balloon-red", 1.6, -0.2, 0.7, { y: 1.8, on: 1, bob: 0.1, say: "Up, up, up!" }], ["who:小羽:sad", 1.85, 0.75, 1.3, { say: "Oh, no..." }]]],
    ["grass", ["Hello, says Giraffe.", "I'm very, very big. I can get it!"], [["長頸氣球", 0.4, 0.45, 2.3, { say: "Here is your balloon!" }], ["who:小羽:happy:up,up", -1.35, 0.75, 1.35, { say: "Yes! Yes!" }]]],
    ["grass", ["Thank you, Giraffe!", "Do you like my balloon?"], [["giraffe", 0.95, 0.4, 2, { say: "I like it!" }], ["who:小羽:happy:up,down", -0.65, 0.7, 1.4, { say: "Thank you!" }], ["#balloon-red", -1.05, 0.72, 0.7, { y: 1.2, on: 1, bob: 0.04 }]]],
    ["grass", ["One balloon for the girl.", "And one big balloon for Giraffe!"], [["長頸氣球", 0.75, 0.4, 2.3, { say: "I'm happy!" }], ["who:小羽:happy:up,down", -0.95, 0.7, 1.4, { say: "I'm happy, too!" }], ["#balloon-blue", -1.35, 0.72, 0.7, { y: 1.2, on: 1, bob: 0.04 }], ["dog", -2.2, 0.6, 0.85, { say: "Woof! And me?" }]], { fx: ["petal"] }],
  ], [
    ["Who can get the balloon?", [["Giraffe can get it!", ["one", { w: "giraffe" }]], ["Dog can't get it.", ["one", { w: "dog" }]], ["Monkey can't get it.", ["one", { w: "monkey" }]]]],
    ["What color is the balloon?", [["It's a red balloon.", ["tint", { w: "balloon", hue: "red" }]], ["That's a green balloon.", ["tint", { w: "balloon", hue: "green" }]], ["That's a yellow balloon.", ["tint", { w: "balloon", hue: "yellow" }]]]],
    ["Whoosh! Which one?", [["Here comes the wind!", ["weather", { who: "dog", at: "in the wind" }]], ["That's the rain.", ["weather", { who: "dog", at: "in the rain" }]], ["That's the snow.", ["weather", { who: "dog", at: "in the snow" }]]]],
  ]);

  // ---------- 21 蔬菜 ----------
  book("w21", "The Big Carrot", "好大的紅蘿蔔", { bg: "#8a5a3a", fg: "#ffd98a", deco: "wood", items: [["蘿蔔:out", 236, 486, 170], ["小兔", 408, 330, 118], ["mouse", 104, 344, 96]] }, [
    ["farm", ["Grandpa has a big carrot.", "It's a very, very big carrot!"], [["蘿蔔:in", 0.6, 0.7, 1.35, { say: "I'm a big carrot!" }], ["who:阿公:happy", -1, 0.6, 1.75, { say: "Wow! It's big!" }], TREE]],
    ["farm", ["Grandpa pulls. One, two, three!", "No. It can't come out."], [["蘿蔔:in", 0.9, 0.7, 1.35, { say: "No, no, no!" }], ["who:阿公:shut:fwd,fwd", -0.35, 0.65, 1.75, { lean: 0.16, say: "One, two, three!" }]]],
    ["farm", ["Grandma pulls. One, two, three!", "No. It can't come out."], [["蘿蔔:in", 1.35, 0.7, 1.3, { say: "No, no, no!" }], ["who:阿公:shut:fwd,fwd", 0.2, 0.65, 1.7, { lean: 0.16, say: "Pull!" }], ["who:阿嬤:shut:fwd,fwd", -0.85, 0.6, 1.65, { lean: 0.16, say: "Pull!" }]]],
    ["farm", ["The boy pulls. The dog pulls.", "No. It can't come out."], [["蘿蔔:in", 1.85, 0.7, 1.25, { say: "No, no, no!" }], ["who:阿公:shut:fwd,fwd", 0.85, 0.65, 1.6, { lean: 0.16, say: "Pull!" }], ["who:阿嬤:shut:fwd,fwd", -0.05, 0.6, 1.55, { lean: 0.16, say: "Pull!" }], ["who:小杉:shut:fwd,fwd", -0.95, 0.65, 1.3, { lean: 0.16, say: "Pull!" }], ["dog", -2, 0.7, 0.95, { flip: 1, say: "Woof!" }]]],
    ["farm", ["Here comes small Mouse.", "I can help! One, two, three!"], [["mouse", -0.55, 0.85, 0.75, { flip: 1, say: "I can help!" }], ["dog", 0.55, 0.65, 0.95, { flip: 1, say: "Woof!" }], ["who:小杉:shut:fwd,fwd", 1.55, 0.6, 1.3, { lean: 0.16, say: "Pull!" }], ["蘿蔔:in", 2.4, 0.6, 0.9]]],
    ["farm", ["POP! Out it comes!", "But look! Who is that?"], [["蘿蔔:out", -0.1, 0.6, 1, { y: 0.5, on: 1, say: "Hello!" }], ["兔:white:shut:lr", 1.55, 0.65, 1.35, { say: "It's my carrot! My carrot!" }], ["who:阿公:shock:up,up", -1.8, 0.5, 1.6, { say: "It's a rabbit!" }]]],
    ["farm", ["Rabbit! Are you pulling, too?", "Come and eat with us."], [["湯", 0, 0.65, 1.15, { say: "Yum!" }], ["兔:white:happy", 1.25, 0.6, 1.35, { say: "Thank you!" }], ["who:阿公:happy", -1.2, 0.5, 1.6, { say: "Come and eat!" }], ["who:阿嬤:happy", -2.1, 0.4, 1.55, { say: "It's hot!" }], ["mouse", 2.2, 0.8, 0.6, { say: "I can help!" }]]],
  ], [
    ["Who says: I can help?", [["Mouse can help!", ["one", { w: "mouse" }]], ["That's a cow.", ["one", { w: "cow" }]], ["That's a cat.", ["one", { w: "cat" }]]]],
    ["Pop! Who is pulling, too?", [["Rabbit is pulling, too!", art("兔:white:shut:lr")], ["That's a bear.", ["one", { w: "bear" }]], ["That's a pig.", ["one", { w: "pig" }]]]],
    ["What does Grandpa have?", [["A very big carrot!", ["one", { w: "carrot" }]], ["That's an onion.", ["one", { w: "onion" }]], ["That's a tomato.", ["one", { w: "tomato" }]]]],
  ]);

  // ---------- 22 海裡 ----------
  book("w22", "Eight Socks", "八隻襪子", { bg: "#234c70", fg: "#ffd1c4", deco: "wave", items: [["八腳:8:happy", 250, 486, 290]] }, [
    ["sea", ["The sea is cold.", "Octopus is cold."], [["八腳:0:sad", 0, 0.55, 1.45, { say: "I'm cold!" }], ["tropical-fish", 1.9, 0.6, 0.6, { y: 0.1, bob: 0.06, say: "I'm not cold!" }]]],
    ["sea", ["I want some socks, says Octopus.", "Here you are, says Crab. One sock, two socks."], [["八腳:2:think", 0.65, 0.5, 1.45, { say: "One sock, two socks." }], ["crab", -1.35, 0.75, 0.85, { say: "Here you are!" }]]],
    ["sea", ["Thank you! But look at my legs.", "One, two, three, four, five, six, seven, EIGHT!"], [["八腳:2:shock", 0, 0.55, 1.65, { say: "I have eight legs!" }], ["crab", -2, 0.75, 0.7, { say: "Oh, no!" }]]],
    ["sea", ["Dolphin has two more.", "Three, four."], [["八腳:4:happy", 0.8, 0.5, 1.45, { say: "Thank you, Dolphin!" }], ["dolphin", -1.35, 0.5, 1.15, { y: 0.1, on: 1, bob: 0.05, say: "Here you are!" }]]],
    ["sea", ["Whale is big. Whale has four more!", "Five, six, seven, eight!"], [["whale", -1.05, 0.2, 1.75, { bob: 0.04, say: "Here you are!" }], ["八腳:8:happy", 1.25, 0.65, 1.35, { say: "Eight socks!" }]]],
    ["sea", ["I want socks, too, says small Fish.", "But, Fish! You have no legs!"], [["魚", -1.2, 0.7, 0.95, { y: 0.15, on: 1, bob: 0.05, say: "I want socks, too!" }], ["八腳:8:shock", 0.95, 0.5, 1.4, { say: "You have no legs!" }]]],
    ["sea", ["Here is a hat for you.", "Octopus is happy. Fish is happy, too."], [["魚:hat", -1.2, 0.7, 1.15, { y: 0.15, on: 1, bob: 0.05, say: "I like my hat!" }], ["八腳:8:happy", 0.95, 0.5, 1.45, { say: "I like my socks!" }]], { fx: ["petal"] }],
  ], [
    ["Who has eight legs?", [["Octopus has eight legs!", ["one", { w: "octopus" }]], ["That's a shark.", ["one", { w: "shark" }]], ["That's a seal.", ["one", { w: "seal" }]]]],
    ["What does Fish have now?", [["Fish has a hat!", ["one", { w: "hat" }]], ["Those are socks.", ["one", { w: "socks" }]], ["Those are gloves.", ["one", { w: "gloves" }]]]],
    ["Who has four socks for Octopus?", [["Whale has four socks!", ["one", { w: "whale" }]], ["That's a jellyfish.", ["one", { w: "jellyfish" }]], ["That's a shell.", ["one", { w: "shell" }]]]],
  ]);

  // ---------- 23 上學 ----------
  book("w23", "Dog Goes to School", "小狗去上學", { bg: "#2f7a50", fg: "#fff3c4", deco: "dot", items: [["dog", 230, 492, 250], ["backpack", 392, 492, 150]] }, [
    ["street", ["The girl goes to school.", "Dog goes to school, too!"], [["who:小羽:happy:wave,down", -0.3, 0.7, 1.5, { say: "Bye-bye, Dog!" }], ["dog", 1.05, 0.7, 1.1, { flip: 1, say: "Woof! Me, too!" }], ["backpack", 2, 0.75, 0.65, { say: "A bag!" }]]],
    ["class", ["Open your books, says the teacher.", "Dog! Don't eat the book!"], [["who:老師:happy", 1.55, 0.2, 1.85, { say: "Open your books!" }], ["狗咬:book", 0.1, 0.75, 1.2, { say: "Yum!" }], ["who:小羽:shock", -1.55, 0.65, 1.45, { say: "My book!" }]]],
    ["class", ["Where is my ruler?", "Dog has the ruler!"], [["who:小杉:think", -1.35, 0.65, 1.5, { say: "Where is my ruler?" }], ["狗咬:ruler", 0.75, 0.75, 1.2, { say: "Woof!" }], ["pencil", 2.1, 0.8, 0.6, { say: "I'm a pencil!" }]]],
    ["class", ["Dog, sit on the chair, please.", "Good dog!"], [["chair", 0.35, 0.4, 1.45], ["dog-face", 0.35, 0.55, 0.8, { y: 0.7, on: 1, say: "Woof! I'm good!" }], ["who:老師:happy:down,wave", -1.35, 0.3, 1.8, { say: "Good dog!" }], ["alarm-clock", 2, 0.6, 0.65, { say: "Ring!" }]]],
    ["class", ["What is this? asks the teacher.", "It's red. You can eat it."], [["who:老師:think", 1.35, 0.25, 1.85, { say: "What is it?" }], ["問號", 0.1, 0.8, 0.8, { say: "It's red!" }], ["dog", -1.35, 0.7, 1.05, { flip: 1, say: "Woof! Woof!" }]]],
    ["class", ["Dog has it! It's an apple!", "Wow! Good dog!"], [["dog", -0.55, 0.7, 1.25, { say: "Woof!" }], ["red-apple", -1.45, 0.85, 0.55, { say: "An apple!" }], ["who:老師:shock", 1.35, 0.25, 1.85, { say: "You are good!" }], ["who:小羽:happy:up,up", 0.5, 0.45, 1.4, { say: "Good dog!" }]]],
    ["street", ["Ring, ring! Let's go home.", "Can Dog come again? Yes!"], [["who:老師:happy:wave,down", 1.75, 0.2, 1.75, { say: "Bye-bye, Dog!" }], ["dog", 0.15, 0.75, 1.1, { say: "Woof! I like school!" }], ["who:小羽:happy", -1.1, 0.7, 1.45, { say: "Let's go home!" }], ["backpack", -2.05, 0.75, 0.6]]],
  ], [
    ["What does Dog eat?", [["Dog eats the book!", ["one", { w: "book" }]], ["That's a crayon.", ["one", { w: "crayon" }]], ["Those are scissors.", ["one", { w: "scissors" }]]]],
    ["It's red. You can eat it. What is it?", [["It's an apple!", ["one", { w: "apple" }]], ["That's a banana.", ["one", { w: "banana" }]], ["That's a red ball. You can't eat it!", ["tint", { w: "ball", hue: "red" }]]]],
    ["Where is Dog sitting?", [["Dog is on the chair.", ["place", { w: "dog", at: "on the chair" }]], ["That dog is under the table.", ["place", { w: "dog", at: "under the table" }]], ["That dog is in the box.", ["place", { w: "dog", at: "in the box" }]]]],
  ]);

  // ---------- 24 工作 ----------
  book("w24", "What Do You Want to Be?", "你長大想做什麼？", { bg: "#2b659a", fg: "#ffe27a", deco: "star", items: [["astronaut", 150, 330, 140], ["firefighter", 352, 330, 136], ["cat", 250, 494, 150]] }, [
    ["class", ["What do you want to be?", "Everyone, tell me!"], [["who:老師:happy:wave,down", 1.4, 0.2, 1.85, { say: "What do you want to be?" }], ["who:小杉:think", -1.4, 0.7, 1.4, { say: "Me? Me?" }], ["who:小羽:happy:up,down", -0.4, 0.7, 1.4, { say: "Me! Me!" }]]],
    ["street", ["I want to be a firefighter!", "I can help people."], [["firefighter", -0.9, 0.7, 1.25, { say: "I can help!" }], ["fire-engine", 1, 0.45, 1.45, { say: "Wee-oo! Wee-oo!" }]]],
    ["sky", ["I want to be a pilot!", "I can go up, up, up!"], [["airplane", 0.8, 0.2, 1.4, { y: 0.8, on: 1, bob: 0.08, say: "Up, up, up!" }], ["pilot", -1.15, 0.7, 1.2, { say: "I'm a pilot!" }]]],
    ["space", ["I want to be an astronaut!", "I can walk on the moon!"], [["astronaut", -0.5, 0.7, 1.3, { say: "Hello, Moon!" }], ["rocket", 1.4, 0.3, 1.6, { say: "Three, two, one!" }], ["star", -2, -0.3, 0.5, { y: 1.5, on: 1, glow: 1 }]]],
    ["farm", ["I want to be a farmer!", "I like cows and pigs and big carrots!"], [["farmer", -0.9, 0.7, 1.25, { say: "Good morning, Cow!" }], ["cow", 0.8, 0.45, 1.4, { say: "Moo! Good morning!" }], ["carrot", 2.05, 0.8, 0.65, { say: "I'm big!" }]]],
    ["room", ["I want to be a doctor!", "Say ah, please."], [["health-worker", -0.95, 0.7, 1.25, { say: "Say ah, please!" }], ["teddy-bear", 0.75, 0.75, 1.05, { say: "Ah!" }], ["face-with-thermometer", 1.95, 0.7, 0.65, { say: "I'm sick." }]]],
    ["room", ["And you, Cat? What do you want to be?", "Meow. I want to be... a cat. Zzz..."], [["cat", 0, 0.7, 1.3, { say: "Zzz..." }], ["who:小羽:think", -1.6, 0.6, 1.4, { say: "A cat?" }], ["who:小杉:happy", 1.65, 0.6, 1.4, { say: "Ha, ha, ha!" }]]],
  ], [
    ["Who can go up, up, up?", [["The pilot can go up!", ["one", { w: "pilot" }]], ["That's a farmer.", ["one", { w: "farmer" }]], ["That's a teacher.", ["one", { w: "teacher" }]]]],
    ["Who can walk on the moon?", [["The astronaut can walk on the moon!", ["one", { w: "astronaut" }]], ["That's a doctor.", ["one", { w: "doctor" }]], ["That's a police officer.", ["one", { w: "police officer" }]]]],
    ["What does Cat want to be?", [["Cat wants to be a cat!", ["one", { w: "cat" }]], ["That's a firefighter.", ["one", { w: "firefighter" }]], ["That's a dog.", ["one", { w: "dog" }]]]],
  ]);

  // ---------- 25 大家來幫忙 ----------
  book("w25", "Cat Is on the House!", "貓咪在屋頂上！", { bg: "#c9402f", fg: "#ffe9b0", deco: "road", items: [["屋", 250, 498, 268], ["cat-face", 250, 250, 80]] }, [
    ["street", ["Meow! Meow!", "Oh, no! Cat is on the house!"], [["屋", 0.6, 0.25, 1.75, { say: "Help!" }], ["cat-face", 0.6, 0.3, 0.55, { y: 1.62, on: 1, say: "Meow! Help!" }], ["who:小羽:shock:up,up", -1.3, 0.75, 1.4, { say: "Cat! Come down!" }]]],
    ["street", ["The teacher can't get Cat.", "She is too small."], [["屋", 0.9, 0.2, 1.75], ["cat-face", 0.9, 0.25, 0.55, { y: 1.62, on: 1, say: "Meow!" }], ["who:老師:shock:up,up", -0.75, 0.75, 1.7, { say: "I can't get Cat!" }], ["who:小羽:sad", -2, 0.65, 1.3]]],
    ["street", ["The police officer can't get Cat.", "He is too small."], [["屋", 0.9, 0.2, 1.75], ["cat-face", 0.9, 0.25, 0.55, { y: 1.62, on: 1, say: "Meow! Meow!" }], ["police-officer", -0.8, 0.75, 1.1, { say: "I can't get Cat!" }], ["who:老師:sad", -1.95, 0.5, 1.6]]],
    ["street", ["Wee-oo! Wee-oo!", "Here comes the fire truck!"], [["fire-engine", 0.4, 0.6, 1.6, { say: "Wee-oo! Wee-oo!", bob: 0.02, speed: 6 }], ["who:小羽:happy:up,up", -1.6, 0.7, 1.4, { say: "Help! Help!" }]]],
    ["street", ["The firefighter goes up, up, up.", "Come here, Cat!"], [["屋", 0.8, 0.1, 1.75], ["梯子", -0.05, 0.5, 1.75], ["firefighter", -0.05, 0.6, 0.72, { y: 1.05, on: 1, say: "Come here, Cat!" }], ["cat-face", 0.95, 0.2, 0.55, { y: 1.55, on: 1, say: "Meow?" }], ["fire-engine", -1.95, 0.4, 1]]],
    ["street", ["Hop! Hop! Hop!", "Cat comes down. Good cat!"], [["cat", -0.35, 0.8, 0.95, { say: "Meow! I can hop!" }], ["who:小羽:happy:up,up", -1.55, 0.65, 1.4, { say: "Good cat!" }], ["屋", 1.1, 0.1, 1.7], ["firefighter", 1.1, 0.15, 0.6, { y: 1.55, on: 1, say: "Oh!" }]]],
    ["street", ["But look! Who is on the house now?", "Help! I can't come down!"], [["屋", 0.35, 0.3, 1.8, { say: "Hello again!" }], ["firefighter", 0.35, 0.35, 0.75, { y: 1.62, on: 1, say: "Help! Help!" }], ["cat", -1.6, 0.8, 0.85, { say: "Meow! Hop, hop, hop!" }], ["police-officer", 2.15, 0.75, 0.9, { say: "Oh, no!" }]]],
  ], [
    ["Wee-oo! Wee-oo! What is it?", [["It's the fire truck!", ["one", { w: "fire truck" }]], ["That's a bus.", ["one", { w: "bus" }]], ["That's a train.", ["one", { w: "train" }]]]],
    ["Who comes down? Hop, hop, hop!", [["Cat comes down!", ["one", { w: "cat" }]], ["That's a rabbit.", ["one", { w: "rabbit" }]], ["That's a frog.", ["one", { w: "frog" }]]]],
    ["Who is on the house now?", [["The firefighter is on the house!", ["one", { w: "firefighter" }]], ["That's the teacher.", ["one", { w: "teacher" }]], ["That's the police officer.", ["one", { w: "police officer" }]]]],
  ]);

  // ---------- 26 大派對 ----------
  book("w26", "The Big Party", "大派對", { bg: "#6b4f7d", fg: "#ffd98a", deco: "lamp", items: [["小熊:happy", 96, 492, 150], ["penguin", 206, 492, 122], ["八腳:8:happy", 366, 492, 170], ["duck", 236, 372, 76]] }, [
    ["meadow", ["Come in! Come in!", "It's a big, big party!"], [["小熊:happy:up", -0.5, 0.65, 1.6, { say: "Hello, everyone!" }], ["兔:white:happy:lr", 0.8, 0.65, 1.5, { say: "Come in!" }], ["#balloon-red", -2.1, 0, 0.8, { y: 1.1, bob: 0.06 }], ["#balloon-yellow", 2.15, 0, 0.8, { y: 1.15, bob: 0.06 }], ["party-popper", -1.65, 0.8, 0.6, { say: "Pop!" }]], { fx: ["petal"] }],
    ["meadow", ["Bear has two red apples.", "Rabbit has a big watermelon."], [["小熊:happy", -1.7, 0.6, 1.5, { say: "Two red apples!" }], ["red-apple", -0.95, 0.85, 0.45, { say: "One!" }], ["red-apple", -0.5, 0.9, 0.45, { say: "Two!" }], ["watermelon", 0.55, 0.7, 1.05, { say: "I'm big!" }], ["兔:white:happy", 1.75, 0.6, 1.45, { say: "I like watermelons!" }]]],
    ["meadow", ["Octopus has eight socks.", "Mouse has one."], [["八腳:8:happy", -0.55, 0.6, 1.5, { say: "Eight socks!" }], ["鼠穿:sock", 1.5, 0.75, 0.9, { say: "One sock!" }], PINE]],
    ["meadow", ["Robot has a guitar. Teddy bear has a drum.", "La, la, la! Boom, boom, boom!"], [["robot", -1.35, 0.65, 1.25, { say: "La, la, la!", sway: 0.05, speed: 3 }], ["guitar", -0.5, 0.8, 0.8, { say: "La, la, la!" }], ["drum", 0.55, 0.8, 0.8, { say: "Boom, boom!" }], ["teddy-bear", 1.4, 0.65, 1.15, { say: "Boom, boom!", bob: 0.04, speed: 5 }]]],
    ["meadow", ["Penguin can dance! Sheep can dance!", "Everyone can dance!"], [["penguin", -1.5, 0.75, 1, { sway: 0.14, speed: 4, say: "I can dance!" }], ["ewe", 0, 0.65, 1, { sway: 0.12, speed: 4, say: "Baa, baa!" }], ["cow", 1.55, 0.4, 1.4, { sway: 0.1, speed: 4, say: "Moo, moo!" }], ["duck", -0.75, 0.9, 0.55, { sway: 0.14, speed: 4, say: "Quack!" }]], { fx: ["petal"] }],
    ["meadow", ["But where is Cat?", "Look up! Cat is in the tree!"], [["deciduous-tree", 0.85, 0, 2.2, { sway: 0.006 }], ["cat-face", 0.85, 0.16, 0.72, { y: 1.15, on: 1, say: "Meow! I'm here!" }], ["dog", -1.3, 0.75, 1.2, { say: "Woof! Cat!" }], ["小熊:shock:up", -2.3, 0.4, 1.3, { say: "Oh! Cat!" }]]],
    ["meadow", ["Everyone, look here!", "One, two, three... Cheese!"], [["獅:happy", -2, 0, 1.15, { say: "Roar!" }], ["elephant", -1, -0.2, 1.6, { say: "Cheese!" }], ["giraffe", 0.9, -0.2, 2, { say: "Cheese!" }], ["cow", 2.05, 0, 1.3, { say: "Moo!" }], ["小熊:happy", -1.35, 0.7, 1.1, { say: "Cheese!" }], ["cat", -0.45, 0.85, 0.65, { say: "Meow!" }], ["penguin", 0.2, 0.8, 0.75, { say: "Cheese!" }], ["兔:white:happy", 0.95, 0.7, 1.05, { say: "Cheese!" }], ["dog", 1.8, 0.82, 0.75, { say: "Woof!" }]], { fx: ["petal"] }],
    ["starry", ["Good night, Bear. Good night, Cat.", "Good night, everyone!"], [["月:sleep", 1.2, -0.45, 1.2, { y: 1, on: 1, glow: 1, say: "Good night!" }], ["小熊:sleep", -1.5, 0.65, 1.3, { say: "Zzz..." }], ["兔:white:sleep", -0.6, 0.7, 1.2, { say: "Zzz..." }], ["dog", 0.5, 0.8, 0.8, { say: "Zzz..." }], ["cat", 1.35, 0.85, 0.65, { say: "Good night! Meow." }]], { fx: ["star", "firefly"] }],
  ], [
    ["Who has eight socks?", [["Octopus has eight socks!", ["one", { w: "octopus" }]], ["Mouse has one sock.", ["one", { w: "mouse" }]], ["That's a crab.", ["one", { w: "crab" }]]]],
    ["La, la, la! What does Robot have?", [["Robot has a guitar!", ["one", { w: "guitar" }]], ["Teddy bear has a drum.", ["one", { w: "drum" }]], ["That's a kite.", ["one", { w: "kite" }]]]],
    ["Look up! Where is Cat?", [["Cat is in the tree!", ["place", { w: "cat", at: "in the tree" }]], ["That cat is on the boat.", ["place", { w: "cat", at: "on the boat" }]], ["That cat is behind the box.", ["place", { w: "cat", at: "behind the box" }]]]],
  ]);
})(typeof window !== "undefined" ? window : globalThis);
