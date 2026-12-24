(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 英文小書第 11–26 本（2026-12-24）。寫法見 js/tots-books.js。
  if (!L.TotsBooks) return;
  const { book, art } = L.TotsBooks;
  const TREE = ["deciduous-tree", -2.45, -0.55, 1.95, { sway: 0.012 }],
    PINE = ["evergreen-tree", 2.45, -0.5, 1.8, { sway: 0.012 }],
    MOON = ["crescent-moon", 1.75, -0.75, 0.75, { y: 1.4, on: 1, glow: 1 }];

  // ---------- 11 玩具 ----------
  book("w11", "Toy Night", "玩具的晚上", { bg: "#1f4159", fg: "#ffd98a", deco: "star", items: [["robot", 170, 492, 210], ["teddy-bear", 350, 492, 180]] }, [
    ["roomnight", ["Good night.", "The boy is sleeping."], [["person-in-bed", -0.9, 0.35, 1.35, { say: "Zzz..." }], ["robot", 1.15, 0.75, 0.9, { say: "..." }], ["teddy-bear", 1.95, 0.6, 0.8, { say: "..." }], MOON]],
    ["roomnight", ["Shh! Look at the toys.", "The toys are not sleeping!"], [["robot", -0.7, 0.75, 1.15, { say: "Hello!" }], ["teddy-bear", 0.55, 0.75, 1, { say: "Good morning!" }], ["yo-yo", 1.7, 0.8, 0.65, { say: "Up and down!" }], ["soccer-ball", -1.9, 0.8, 0.65, { say: "Let's play!" }]]],
    ["roomnight", ["Robot has a guitar.", "La, la, la!"], [["robot", -0.55, 0.65, 1.45, { say: "La, la, la!", sway: 0.05, speed: 3 }], ["guitar", 0.55, 0.8, 1, { say: "La, la, la!" }], ["musical-note", 1.6, 0.2, 0.45, { y: 1.3, on: 1, bob: 0.1 }], ["musical-note", -1.7, 0.2, 0.4, { y: 1.5, on: 1, bob: 0.1 }]]],
    ["roomnight", ["Teddy bear has a drum.", "Boom! Boom! Boom!"], [["teddy-bear", -0.7, 0.65, 1.35, { say: "Boom! Boom!", bob: 0.04, speed: 5 }], ["drum", 0.55, 0.8, 0.95, { say: "Boom!" }], ["robot", 2, 0.35, 1, { say: "La, la, la!" }]]],
    ["roomnight", ["The ball goes up and down.", "Up! Down! Up! Down!"], [["soccer-ball", 0, 0.7, 0.9, { y: 0.5, on: 1, bob: 0.32, speed: 4, say: "Up! Down!" }], ["teddy-bear", -1.6, 0.6, 1, { say: "Up! Down!" }], ["robot", 1.6, 0.6, 1.1, { say: "Down! Up!" }]]],
    ["roomnight", ["Shh! Stop! Stop!", "The boy is up!"], [["who:小杉:look", 0.2, 0.55, 1.7, { say: "What is it?" }], ["teddy-bear", -1.3, 0.8, 0.85, { say: "..." }], ["robot", 1.6, 0.75, 0.95, { say: "..." }], ["drum", -2.1, 0.7, 0.6], ["soccer-ball", 2.3, 0.8, 0.5]]],
    ["room", ["Good morning, Robot.", "Why do you have my guitar?"], [["who:小杉:think", -1, 0.65, 1.65, { say: "Why?" }], ["robot", 0.75, 0.7, 1.15, { say: "..." }], ["guitar", 1.55, 0.8, 0.9, { say: "La!" }], ["teddy-bear", 2.3, 0.6, 0.75, { say: "Shh!" }]]],
  ], [
    ["Who has a guitar?", [["Robot has a guitar!", ["one", { w: "robot" }]], ["Teddy bear has a drum.", ["one", { w: "teddy bear" }]], ["That's a ball.", ["one", { w: "ball" }]]]],
    ["Boom! Boom! Boom! What is it?", [["It's a drum!", ["one", { w: "drum" }]], ["That's a guitar.", ["one", { w: "guitar" }]], ["That's a kite.", ["one", { w: "kite" }]]]],
    ["Good night! Which one?", [["This bear is sleeping. Good night!", ["act", { who: "bear", doing: "sleeping" }]], ["This bear is singing.", ["act", { who: "bear", doing: "singing" }]], ["This bear is eating.", ["act", { who: "bear", doing: "eating" }]]]],
  ]);

  // ---------- 12 家裡 ----------
  book("w12", "Where Is My Key?", "我的鑰匙在哪裡？", { bg: "#c98a4b", fg: "#fff6d8", deco: "wood", items: [["who:阿公:think", 170, 496, 280], ["dog-face", 360, 492, 160]] }, [
    ["room", ["Grandpa has a new door.", "But where is the key?"], [["door", 1.55, -0.55, 1.95, { say: "I'm closed!" }], ["who:阿公:think", -0.35, 0.6, 1.8, { say: "Where is my key?" }], ["dog", -1.9, 0.65, 1.1, { say: "Woof?" }]]],
    ["room", ["Is it under the bed?", "No. That's a cat."], [["bed", 0.8, 0.1, 1.45, { say: "Look under the bed!" }], ["cat", 0.45, 0.75, 0.75, { say: "Meow!" }], ["who:阿公:look", -1.3, 0.6, 1.7, { say: "It's not a key." }]]],
    ["room", ["Is it on the chair?", "No. That's a spoon."], [["chair", 0.7, 0.35, 1.5, { say: "Look at the chair!" }], ["spoon", 0.62, 0.5, 0.55, { y: 0.72, on: 1, say: "I'm a spoon!" }], ["who:阿公:think", -1.2, 0.6, 1.75, { say: "It's not a key." }]]],
    ["room", ["Is it in the cup?", "No. That's milk!"], [["桌", 0.8, 0.2, 0.95], ["hot-beverage", 0.8, 0.3, 0.6, { y: 0.93, on: 1, say: "Milk!" }], ["who:阿公:shock", -1.2, 0.6, 1.75, { say: "Oh! It's hot!" }]]],
    ["room", ["Is it behind the TV?", "No. That's a clock."], [["television", 0.65, 0.2, 1.35, { say: "Hello! I'm a TV." }], ["alarm-clock", 1.75, 0.7, 0.75, { say: "Ring, ring!" }], ["who:阿公:sad", -1.25, 0.6, 1.75, { say: "Where is my key?" }], ["dog", -2.3, 0.7, 0.9, { say: "Woof! Woof!" }]]],
    ["room", ["Woof! Woof!", "Look at Dog. What is that?"], [["dog-face", 0.35, 0.65, 1.15, { say: "Woof! Woof!" }], ["key", 0.35, 0.82, 0.38, { y: -0.02, on: 1, say: "I'm the key!" }], ["who:阿公:shock:up,up", -1.4, 0.55, 1.75, { say: "My key!" }]]],
    ["room", ["The key is on Dog!", "Thank you, Dog. Good dog!"], [["door", 1.75, -0.55, 1.95, { say: "I'm open!" }], ["dog", 0.55, 0.7, 1.25, { say: "Woof!" }], ["who:阿公:happy:up,down", -0.85, 0.55, 1.75, { say: "Good dog!" }], ["cat", -2.2, 0.7, 0.8, { say: "Meow!" }]]],
  ], [
    ["Who has the key?", [["Dog has the key!", ["one", { w: "dog" }]], ["That's a cat.", ["one", { w: "cat" }]], ["That's a mouse.", ["one", { w: "mouse" }]]]],
    ["What is under the bed?", [["A cat is under the bed.", ["place", { w: "cat", at: "under the bed" }]], ["That cat is on the bed.", ["place", { w: "cat", at: "on the bed" }]], ["That cat is in the box.", ["place", { w: "cat", at: "in the box" }]]]],
    ["Now the door is open. Which one?", [["The door is open!", ["open", { w: "door", on: 1 }]], ["This door is closed.", ["open", { w: "door", on: 0 }]], ["This window is closed.", ["open", { w: "window", on: 0 }]]]],
  ]);

  // ---------- 13 車子 ----------
  book("w13", "One Sheep, Two Sheep", "一隻羊，兩隻羊", { bg: "#58a657", fg: "#fffdf6", deco: "road", items: [["司機:sleep", 190, 470, 210], ["ewe", 404, 492, 140]] }, [
    ["street", ["Here comes the bus.", "Beep, beep!"], [["司機:happy", 0, 0.55, 1.55, { say: "Beep, beep!" }], ["tulip", 2.35, 0.5, 0.7]]],
    ["street", ["Stop! A sheep is on the road."], [["司機:shock", -1.25, 0.45, 1.45, { say: "Stop!" }], ["ewe", 1.25, 0.75, 1.15, { say: "Baa!" }]]],
    ["street", ["The car stops. The truck stops.", "The bike stops."], [["automobile", -1.85, 0.6, 1, { say: "Beep!" }], ["delivery-truck", -0.35, 0.45, 1.3, { say: "Beep, beep!" }], ["bicycle", 1.1, 0.75, 0.95, { say: "Ring, ring!" }], ["ewe", 2.2, 0.7, 0.85, { say: "Baa!" }]]],
    ["street", ["One sheep. Two sheep.", "Three sheep. Four sheep."], [["ewe", -1.8, 0.75, 0.9, { say: "One!" }], ["ewe", -0.65, 0.6, 0.9, { say: "Two!" }], ["ewe", 0.55, 0.78, 0.9, { say: "Three!" }], ["ewe", 1.75, 0.62, 0.9, { say: "Four!" }]]],
    ["street", ["Five sheep. Six sheep. Seven sheep...", "Oh, no! The man on the bus is sleeping!"], [["司機:sleep", -0.95, 0.4, 1.6, { say: "Zzz... Eight sheep... Zzz..." }], ["ewe", 1.2, 0.7, 0.85, { say: "Baa!" }], ["ewe", 2.15, 0.55, 0.8, { say: "Baa!" }]]],
    ["street", ["BEEP! BEEP! BEEP!", "Wake up! Good morning!"], [["司機:shock", -0.9, 0.4, 1.55, { say: "Oh! Good morning!" }], ["ewe", 1.15, 0.75, 1, { say: "Baa! Good morning!" }], ["automobile", 2.3, 0.35, 0.85, { say: "Beep! Beep!" }]]],
    ["street", ["Now the sheep are on the bus.", "Let's go! Beep, beep! Baa, baa!"], [["ewe", -0.6, 0.2, 0.7, { y: 1.3, on: 1, say: "Baa!" }], ["ewe", 0.55, 0.2, 0.7, { y: 1.3, on: 1, say: "Baa, baa!" }], ["司機:happy", 0, 0.5, 1.5, { say: "Let's go!", bob: 0.02, speed: 6 }]]],
  ], [
    ["What is on the road?", [["A sheep is on the road!", ["one", { w: "sheep" }]], ["That's a pig.", ["one", { w: "pig" }]], ["That's a horse.", ["one", { w: "horse" }]]]],
    ["Who is sleeping?", [["The man on the bus is sleeping!", art("司機:sleep", "road")], ["That's a car.", ["one", { w: "car" }]], ["That's a truck.", ["one", { w: "truck" }]]]],
    ["Beep, beep! Baa, baa! Who is on the bus now?", [["The sheep are on the bus!", ["ride", { who: "sheep", w: "bus" }]], ["That's a cat on the bus.", ["ride", { who: "cat", w: "bus" }]], ["That's a dog in the car.", ["ride", { who: "dog", w: "car" }]]]],
  ]);

  // ---------- 14 動物園 ----------
  book("w14", "Shh! Lion Is Sleeping", "噓！獅子在睡覺", { bg: "#d9a51f", fg: "#10302c", deco: "dot", items: [["獅:sleep", 226, 492, 300], ["penguin", 424, 492, 120]] }, [
    ["grass", ["Shh! Lion is sleeping."], [["獅:sleep", 0.2, 0.6, 1.75, { say: "Zzz... Zzz..." }], TREE, ["tulip", 2.2, 0.5, 0.65, { sway: 0.03 }]]],
    ["grass", ["Here comes Elephant.", "Boom! Boom! Boom! Shh!"], [["elephant", -1.1, 0.4, 1.9, { say: "Boom! Boom!" }], ["獅:sleep", 1.45, 0.6, 1.4, { say: "Zzz..." }]]],
    ["grass", ["Here comes Monkey.", "Yum, yum, yum! Shh!"], [["monkey-face", -1.2, 0.7, 1.05, { say: "I like bananas!" }], ["banana", -0.25, 0.85, 0.65, { say: "Yum!" }], ["獅:sleep", 1.45, 0.6, 1.4, { say: "Zzz..." }], TREE]],
    ["grass", ["Here comes Giraffe.", "Giraffe is big, big, big! Shh!"], [["giraffe", -1, 0.4, 2.1, { say: "I'm a big giraffe!" }], ["獅:sleep", 1.45, 0.65, 1.4, { say: "Zzz..." }]]],
    ["grass", ["Here comes small Penguin.", "Ah... ah... ACHOO!"], [["penguin", -0.9, 0.75, 1.1, { say: "Achoo!" }], ["獅:shock", 1.45, 0.6, 1.25, { say: "Zz... What?" }], ["giraffe", -2.35, 0, 1.6, { say: "Shh!" }]]],
    ["grass", ["ROAR! Who is it?"], [["獅:roar", 0, 0.7, 1.85, { say: "ROAR!" }], ["penguin", -1.75, 0.55, 0.75, { say: "Sorry!" }], ["monkey-face", 1.95, 0.4, 0.75, { say: "Oh, no!" }]]],
    ["grass", ["I'm sorry, Lion. I'm cold.", "Come here, says Lion. I'm not cold."], [["獅:happy", 0.6, 0.55, 1.45, { say: "Come here!" }], ["penguin", -0.75, 0.8, 0.95, { say: "Thank you!" }], ["elephant", -2.2, 0, 1.5, { say: "Aww!" }]]],
    ["night", ["Now everyone is sleeping.", "Shh! Good night."], [["獅:sleep", 0.45, 0.5, 1.6, { say: "Zzz..." }], ["penguin", -0.55, 0.8, 0.8, { say: "Zzz..." }], ["elephant", -2, 0.1, 1.55, { say: "Zzz..." }], ["monkey-face", 1.75, 0.75, 0.7, { say: "Zzz..." }], ["giraffe", 2.35, -0.1, 1.75, { say: "Zzz..." }]], { fx: ["star", "firefly"] }],
  ], [
    ["Ah... ah... achoo! Who is it?", [["It's Penguin!", ["one", { w: "penguin" }]], ["That's Giraffe.", ["one", { w: "giraffe" }]], ["That's a zebra.", ["one", { w: "zebra" }]]]],
    ["Who says roar?", [["Lion says roar!", ["one", { w: "lion" }]], ["That's Elephant.", ["one", { w: "elephant" }]], ["That's a panda.", ["one", { w: "panda" }]]]],
    ["Who likes bananas?", [["Monkey likes bananas!", ["one", { w: "monkey" }]], ["That's a snake.", ["one", { w: "snake" }]], ["That's a bear.", ["one", { w: "bear" }]]]],
  ]);

  // ---------- 15 坐公車去玩 ----------
  book("w15", "The Bus to the Zoo", "開往動物園的公車", { bg: "#e4483b", fg: "#fff3c4", deco: "road", items: [["panda", 250, 292, 118], ["bus", 250, 486, 250]] }, [
    ["street", ["This bus goes to the zoo.", "Hello! Come in!"], [["bus", 0.2, 0.5, 1.75, { say: "Beep, beep!" }], ["who:林叔叔:happy:wave,down", -1.85, 0.6, 1.7, { say: "Hello! Come in!" }]]],
    ["street", ["A girl and a boy are on the bus."], [["bus", 0.9, 0.4, 1.7, { say: "Beep, beep!" }], ["who:小羽:happy:up,down", -0.85, 0.7, 1.45, { say: "Hello!" }], ["who:小杉:happy:down,up", -1.75, 0.65, 1.45, { say: "Hello! Hello!" }]]],
    ["street", ["Grandma and a dog are on the bus."], [["bus", 1, 0.4, 1.7, { say: "Beep, beep!" }], ["who:阿嬤:happy", -0.85, 0.65, 1.6, { say: "Good morning!" }], ["dog", -1.95, 0.7, 1.05, { say: "Woof!" }]]],
    ["street", ["Look! Who is that?", "A red hat, a blue bag... It's a panda!"], [["panda", -0.7, 0.65, 1.35, { say: "Good morning!" }], ["#hat-red", -0.72, 0.68, 0.62, { y: 1.12, on: 1 }], ["#bag-blue", 0.25, 0.8, 0.7, { say: "My blue bag!" }], ["bus", 2, 0.2, 1.4, { say: "Beep?" }]]],
    ["street", ["Panda! Why are you on the bus?", "Do you like the zoo?"], [["who:小羽:think", -1.35, 0.65, 1.5, { say: "Why are you here?" }], ["panda", 0.35, 0.7, 1.3, { say: "I like the zoo!" }], ["#hat-red", 0.33, 0.72, 0.6, { y: 1.08, on: 1 }], ["who:阿嬤:shock", 1.85, 0.5, 1.6, { say: "Oh! A panda!" }]]],
    ["meadow", ["Yes, I like the zoo.", "It's my home!"], [["園門", 0.9, -0.15, 1.95, { say: "The zoo!" }], ["panda", -0.75, 0.75, 1.2, { say: "I'm home!" }], ["#hat-red", -0.77, 0.77, 0.55, { y: 0.99, on: 1 }], ["who:小杉:happy", -2, 0.6, 1.4, { say: "Ha, ha!" }]]],
    ["meadow", ["Bye-bye, Panda!", "Come and play, says Panda!"], [["園門", 1.35, -0.2, 1.8], ["panda", 1.35, 0.55, 1, { say: "Come and play!" }], ["who:小羽:happy:up,up", -0.7, 0.7, 1.4, { say: "Bye-bye!" }], ["who:小杉:happy:down,wave", -1.65, 0.7, 1.4, { say: "Bye-bye, Panda!" }], ["bus", -2.5, -0.4, 1.1, { say: "Beep, beep!" }]]],
  ], [
    ["A red hat and a blue bag. Who is it?", [["It's Panda!", ["wear", { who: "panda", item: "hat", hue: "red" }]], ["That's a bear.", ["wear", { who: "bear", item: "hat", hue: "blue" }]], ["That's a dog.", ["wear", { who: "dog", item: "hat", hue: "green" }]]]],
    ["Where is Panda's home?", [["The zoo is Panda's home!", art("園門")], ["That's a boat.", ["one", { w: "boat" }]], ["That's a bed.", ["one", { w: "bed" }]]]],
    ["Who is on the bus with Grandma?", [["A dog!", ["one", { w: "dog" }]], ["That's a lion.", ["one", { w: "lion" }]], ["That's a cow.", ["one", { w: "cow" }]]]],
  ]);

  // ---------- 16 動作 ----------
  book("w16", "I Can Swim!", "我會游泳！", { bg: "#3f86c4", fg: "#ffffff", deco: "wave", items: [["penguin", 250, 480, 280]] }, [
    ["snow", ["Bird can fly.", "Penguin can't fly."], [["bird", 0.9, 0.2, 0.9, { y: 1.15, bob: 0.12, say: "I can fly!" }], ["penguin", -0.8, 0.75, 1.2, { say: "I can't fly." }], PINE]],
    ["snow", ["Bear can climb.", "Penguin can't climb."], [["evergreen-tree", 1.35, 0, 2.15], ["bear", 1.3, 0.2, 0.8, { y: 0.85, on: 1, say: "I can climb!" }], ["penguin", -0.8, 0.75, 1.2, { say: "I can't climb." }]]],
    ["snow", ["Rabbit can run, run, run!", "Penguin can't run."], [["rabbit", 1.55, 0.6, 1.1, { say: "I can run!" }], ["penguin", -0.95, 0.75, 1.2, { lean: 0.2, say: "Oh! I can't run." }], ["evergreen-tree", -2.35, -0.45, 1.7]]],
    ["snow", ["Penguin is sad.", "What can I do?"], [["penguin", 0, 0.75, 1.3, { say: "What can I do?" }], ["cloud", 0, -0.5, 0.9, { y: 1.55, bob: 0.05 }]]],
    ["sea", ["Help! Help!", "My ball is in the water!"], [["rabbit", -1.7, 0.4, 1.05, { say: "Help! My ball!" }], ["#ball-red", 1.35, 0.5, 0.6, { y: 0.1, on: 1, bob: 0.06, say: "Splash!" }], ["bird", 0, -0.2, 0.7, { y: 1.5, bob: 0.1, say: "I can't swim!" }]]],
    ["sea", ["Splash! Look at Penguin!", "Penguin can swim!"], [["penguin", -0.1, 0.55, 1.15, { y: 0.02, on: 1, lean: -0.9, bob: 0.05, say: "I can swim! I can swim!" }], ["#ball-red", 1.7, 0.5, 0.6, { y: 0.1, on: 1, bob: 0.06 }], ["droplet", -1.2, 0.5, 0.35, { y: 0.6, on: 1 }], ["droplet", -1.55, 0.45, 0.3, { y: 0.8, on: 1 }]]],
    ["snow", ["Here is your ball!", "Thank you, Penguin! You can swim!"], [["penguin", -0.55, 0.75, 1.25, { say: "I can swim!" }], ["#ball-red", 0.3, 0.85, 0.55], ["rabbit", 1.2, 0.7, 1.05, { say: "Thank you!" }], ["bird", 0.4, -0.1, 0.65, { y: 1.4, bob: 0.1, say: "Wow!" }], ["bear", 2.3, 0.2, 1.3, { say: "You can swim!" }]], { fx: ["petal"] }],
  ], [
    ["What can Penguin do?", [["Penguin can swim!", ["act", { who: "penguin", doing: "swimming" }]], ["Penguin is not running.", ["act", { who: "penguin", doing: "running" }]], ["Penguin is not riding a bike.", ["act", { who: "penguin", doing: "riding a bike" }]]]],
    ["Where is the ball?", [["The ball is in the water.", ["place", { w: "ball", at: "in the water" }]], ["The ball is in the tree.", ["place", { w: "ball", at: "in the tree" }]], ["The ball is on the bed.", ["place", { w: "ball", at: "on the bed" }]]]],
    ["Who can fly?", [["Bird can fly!", ["one", { w: "bird" }]], ["Bear can climb.", ["one", { w: "bear" }]], ["Rabbit can run.", ["one", { w: "rabbit" }]]]],
  ]);

  // ---------- 17 心情 ----------
  book("w17", "Angry Bear", "生氣的小熊", { bg: "#c4573c", fg: "#fff3c4", deco: "dot", items: [["小熊:angry", 170, 492, 220], ["積木:down", 366, 492, 110]] }, [
    ["room", ["One, two, three, four, five!", "Look at my house, says Bear."], [["積木:up", 0.75, 0.6, 1.4, { say: "I'm big!" }], ["小熊:happy:up", -0.8, 0.7, 1.6, { say: "Look at my house!" }]]],
    ["room", ["CRASH!", "Oh, no! Oh, no!"], [["積木:down", 0.8, 0.7, 0.75, { say: "Crash!" }], ["小熊:shock", -0.9, 0.7, 1.6, { say: "Oh, no!" }], ["cat", 2.2, 0.4, 0.9, { say: "Sorry! Meow!" }]]],
    ["room", ["Bear is angry.", "Very, very, VERY angry!"], [["小熊:angry", 0, 0.75, 1.9, { say: "I'm angry! Grrr!", bob: 0.03, speed: 9 }], ["fire", -1.8, 0.2, 0.7, { say: "Hot! Hot!" }], ["fire", 1.8, 0.2, 0.7, { say: "Hot! Hot!" }]]],
    ["room", ["Bear can count.", "One... two... three... four... five."], [["小熊:calm", 0, 0.75, 1.75, { say: "One... two... three..." }], ["兔:white:look", 1.8, 0.5, 1.3, { say: "Good, Bear." }]]],
    ["room", ["Now Bear is not angry. Bear is sad.", "Rabbit sits with Bear."], [["小熊:sad", -0.45, 0.7, 1.6, { say: "My house..." }], ["兔:white:smile", 0.65, 0.7, 1.5, { say: "I'm here." }]]],
    ["room", ["One, two, three!", "Bear and Rabbit and Cat can do it!"], [["積木:up", 0.1, 0.55, 1.4, { say: "One, two, three!" }], ["小熊:smile:up", -1.4, 0.7, 1.5, { say: "One!" }], ["兔:white:happy:lr", 1.45, 0.7, 1.4, { say: "Two!" }], ["cat", 2.3, 0.6, 0.85, { say: "Three! Meow!" }]]],
    ["room", ["Look! It's a big, big, BIG house!", "Bear is happy."], [["積木:big", 0.35, 0.5, 2.1, { say: "I'm very big!" }], ["小熊:happy:up", -1.15, 0.7, 1.6, { say: "I'm happy!" }], ["兔:white:happy:lr", 1.65, 0.7, 1.4, { say: "Me, too!" }]], { fx: ["petal"] }],
  ], [
    ["Crash! How does Bear feel?", [["Bear is angry!", ["feel", { who: "bear", mood: "angry" }]], ["This bear is happy.", ["feel", { who: "bear", mood: "happy" }]], ["This bear is sleepy.", ["feel", { who: "bear", mood: "sleepy" }]]]],
    ["Who sits with Bear?", [["Rabbit sits with Bear.", art("兔:white:smile", "room")], ["That's a frog.", ["one", { w: "frog" }]], ["That's a monkey.", ["one", { w: "monkey" }]]]],
    ["Now how does Bear feel?", [["Bear is happy!", ["feel", { who: "bear", mood: "happy" }]], ["This bear is sad.", ["feel", { who: "bear", mood: "sad" }]], ["This bear is sick.", ["feel", { who: "bear", mood: "sick" }]]]],
  ]);

  // ---------- 18 天空 ----------
  book("w18", "My Turn!", "換我了！", { bg: "#f08a35", fg: "#fffdf6", deco: "beam", items: [["日:happy", 158, 372, 236], ["月:calm", 366, 500, 230]] }, [
    ["meadow", ["Good morning! It's my turn, says Sun."], [["日:happy", 0.7, -0.45, 1.5, { y: 0.75, on: 1, glow: 1, say: "Good morning!" }], ["duck", -1.3, 0.75, 0.75, { say: "Good morning, Sun!" }], ["tulip", 2.1, 0.5, 0.7, { sway: 0.04 }]]],
    ["rain", ["My turn, says Cloud.", "Drip, drop! It's raining."], [["雨雲:happy", 0.5, -0.4, 1.15, { y: 1.1, on: 1, bob: 0.04, say: "It's my turn!" }], ["duck", -1.3, 0.75, 0.85, { say: "I like the rain!" }], ["frog", 1.8, 0.75, 0.65, { say: "Ribbit! Me, too!" }]]],
    ["meadow", ["My turn, says Rainbow.", "Red, orange, yellow, green, blue, purple!"], [["彩虹臉", 0, -0.6, 2, { y: 0.15, on: 1, say: "Look at me!" }], ["duck", -0.6, 0.8, 0.75, { say: "Wow!" }], ["frog", 0.7, 0.8, 0.6, { say: "Wow!" }]]],
    ["farmdusk", ["Sun is sleepy.", "Good night, Sun."], [["日:sleep", 0.6, -0.5, 1.35, { y: 0.2, on: 1, glow: 1, say: "Good night..." }], ["duck", -1.4, 0.75, 0.8, { say: "Good night, Sun!" }]]],
    ["starry", ["My turn, says Moon."], [["月:calm", 0.6, -0.4, 1.5, { y: 0.75, on: 1, glow: 1, say: "It's my turn!" }], ["duck", -1.4, 0.75, 0.8, { say: "Hello, Moon!" }]], { fx: ["star"] }],
    ["starry", ["Our turn, too, say the stars!", "One star, two stars, three stars..."], [["star", -1.7, -0.2, 0.55, { y: 1.35, on: 1, glow: 1, say: "One!" }], ["star", -0.55, -0.3, 0.55, { y: 1.7, on: 1, glow: 1, say: "Two!" }], ["star", 0.6, -0.2, 0.55, { y: 1.35, on: 1, glow: 1, say: "Three!" }], ["star", 1.75, -0.3, 0.55, { y: 1.7, on: 1, glow: 1, say: "Four!" }], ["duck", 0, 0.8, 0.8, { say: "Five, six... Zzz..." }]], { fx: ["star", "firefly"] }],
    ["meadow", ["Moon is sleepy. Good night, Moon.", "Good morning! It's my turn, says Sun!"], [["日:happy", 0, -0.5, 1.7, { y: 0.6, on: 1, glow: 1, say: "Good morning!" }], ["duck", -1.4, 0.75, 0.85, { say: "Good morning, Sun!" }], ["frog", 1.5, 0.75, 0.65, { say: "Ribbit! Good morning!" }]]],
  ], [
    ["Red, orange, yellow, green, blue, purple! Who is it?", [["It's Rainbow!", art("彩虹臉")], ["That's Cloud.", art("雨雲:happy")], ["That's Moon.", art("月:calm", "night")]]],
    ["It's night. Whose turn is it?", [["It's Moon's turn!", art("月:calm", "night")], ["That's Sun.", art("日:happy")], ["That's Rainbow.", art("彩虹臉")]]],
    ["Who likes the rain?", [["Duck likes the rain!", ["weather", { who: "duck", at: "in the rain" }]], ["Cat is in the sun.", ["weather", { who: "cat", at: "in the sun" }]], ["Pig is in the snow.", ["weather", { who: "pig", at: "in the snow" }]]]],
  ]);
})(typeof window !== "undefined" ? window : globalThis);
