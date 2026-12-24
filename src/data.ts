export interface Phrase { id: string; kn: string; en: string; note?: string; also: string[]; unit: string }
export interface Unit { id: string; sign: string; title: string; goal: string; phrases: Phrase[] }

type Row = [kn: string, en: string, note?: string, also?: string[]];

const unit = (id: string, sign: string, title: string, goal: string, rows: Row[]): Unit => ({
  id, sign, title, goal,
  phrases: rows.map(([kn, en, note, also], i) => ({ id: `${id}-${i}`, kn, en, note, also: also ?? [], unit: id })),
});

// Everyday spoken Kannada as heard around Bengaluru, in the polite form.
// `also` holds the written or fuller forms that the voice check accepts too.
export const UNITS: Unit[] = [
  unit('hello', 'ನಮಸ್ಕಾರ', 'Hello and thanks', 'Greet anyone politely', [
    ['ನಮಸ್ಕಾರ', 'Hello', 'Works at any time of day, with anyone.'],
    ['ಹೇಗಿದ್ದೀರಾ?', 'How are you?', undefined, ['ಹೇಗಿದ್ದೀರಿ']],
    ['ಚೆನ್ನಾಗಿದ್ದೀನಿ', "I'm well", undefined, ['ಚೆನ್ನಾಗಿದ್ದೇನೆ']],
    ['ಹೌದು', 'Yes'],
    ['ಇಲ್ಲ', 'No', 'Also means "there isn\'t any".'],
    ['ಸರಿ', 'Okay'],
    ['ಧನ್ಯವಾದ', 'Thank you', 'A little formal. Plain "thanks" is common too.', ['ಧನ್ಯವಾದಗಳು']],
    ['ಕ್ಷಮಿಸಿ', 'Sorry, excuse me'],
    ['ಬರ್ತೀನಿ', "Bye, I'll be off", 'Literally "I\'ll come", meaning you will be back.', ['ಬರುತ್ತೇನೆ', 'ಬರ್ತೇನೆ']],
  ]),
  unit('stuck', 'ಸಹಾಯ', "When you're stuck", 'Keep the conversation going', [
    ['ಅರ್ಥ ಆಗಲಿಲ್ಲ', "I didn't understand", undefined, ['ಅರ್ಥವಾಗಲಿಲ್ಲ', 'ಅರ್ಥ ಆಗ್ಲಿಲ್ಲ']],
    ['ನಿಧಾನವಾಗಿ ಹೇಳಿ', 'Say it slowly, please', undefined, ['ನಿಧಾನವಾಗಿ ಹೇಳಿ']],
    ['ಇನ್ನೊಂದು ಸಲ ಹೇಳಿ', 'Say it once more, please', undefined, ['ಇನ್ನೊಂದ್ ಸಲ ಹೇಳಿ', 'ಇನ್ನೊಂದ್ಸಲ ಹೇಳಿ']],
    ['ನಂಗೆ ಕನ್ನಡ ಸ್ವಲ್ಪ ಗೊತ್ತು', 'I know a little Kannada', 'ನಂಗೆ is the spoken form of ನನಗೆ, "to me".', ['ನನಗೆ ಕನ್ನಡ ಸ್ವಲ್ಪ ಗೊತ್ತು']],
    ['ಕನ್ನಡ ಕಲೀತಾ ಇದ್ದೀನಿ', "I'm learning Kannada", 'Say this early. People slow down and help.', ['ಕನ್ನಡ ಕಲಿಯುತ್ತಿದ್ದೇನೆ', 'ಕನ್ನಡ ಕಲಿತಾ ಇದ್ದೀನಿ', 'ಕನ್ನಡ ಕಲಿಯುತ್ತಾ ಇದ್ದೇನೆ']],
    ['ನಂಗೆ ಗೊತ್ತಿಲ್ಲ', "I don't know", undefined, ['ನನಗೆ ಗೊತ್ತಿಲ್ಲ']],
    ['ಇದಕ್ಕೆ ಕನ್ನಡದಲ್ಲಿ ಏನಂತಾರೆ?', 'What is this called in Kannada?', 'Point and ask. The quickest way to collect new words.', ['ಇದಕ್ಕೆ ಕನ್ನಡದಲ್ಲಿ ಏನು ಅಂತಾರೆ', 'ಇದಕ್ಕೆ ಕನ್ನಡದಲ್ಲಿ ಏನನ್ನುತ್ತಾರೆ']],
    ['ಇಂಗ್ಲಿಷ್ ಬರುತ್ತಾ?', 'Do you speak English?', 'Literally "does English come?"', ['ಇಂಗ್ಲೀಷ್ ಬರುತ್ತಾ', 'ಇಂಗ್ಲಿಷ್ ಬರತ್ತಾ']],
    ['ಸಹಾಯ ಮಾಡಿ', 'Please help'],
  ]),
  unit('food', 'ಊಟ', 'Food and coffee', 'Order, adjust and pay', [
    ['ಒಂದು ಕಾಫಿ ಕೊಡಿ', 'One coffee, please', 'ಕೊಡಿ is "please give". It goes at the end.'],
    ['ನಂಗೆ ನೀರು ಬೇಕು', 'I want water', undefined, ['ನನಗೆ ನೀರು ಬೇಕು']],
    ['ಏನೇನಿದೆ?', 'What do you have?', undefined, ['ಏನೇನು ಇದೆ', 'ಏನ್ ಏನ್ ಇದೆ']],
    ['ಖಾರ ಕಡಿಮೆ ಹಾಕಿ', 'Make it less spicy', undefined, ['ಖಾರ ಕಮ್ಮಿ ಹಾಕಿ']],
    ['ಸಕ್ಕರೆ ಬೇಡ', 'No sugar', 'ಬೇಡ is "don\'t want", the opposite of ಬೇಕು.'],
    ['ಇದರಲ್ಲಿ ಮೊಟ್ಟೆ ಇದೆಯಾ?', 'Is there egg in this?', undefined, ['ಇದರಲ್ಲಿ ಮೊಟ್ಟೆ ಇದ್ಯಾ']],
    ['ತುಂಬಾ ಚೆನ್ನಾಗಿದೆ', "It's very good"],
    ['ಇನ್ನೂ ಸ್ವಲ್ಪ ಬೇಕು', 'I want a little more', undefined, ['ಇನ್ನು ಸ್ವಲ್ಪ ಬೇಕು']],
    ['ಸಾಕು', 'Enough', 'Useful when someone keeps serving you.'],
    ['ಬಿಲ್ ಕೊಡಿ', 'The bill, please'],
  ]),
  unit('ride', 'ಆಟೋ', 'Autos and buses', 'Get where you are going', [
    ['ಮೆಜೆಸ್ಟಿಕ್‌ಗೆ ಬರ್ತೀರಾ?', 'Will you go to Majestic?', 'Add ಗೆ to a place name to say "to".', ['ಮೆಜೆಸ್ಟಿಕ್‌ಗೆ ಬರುತ್ತೀರಾ']],
    ['ಮೀಟರ್ ಹಾಕಿ', 'Turn on the meter, please'],
    ['ಎಷ್ಟು ಆಗುತ್ತೆ?', 'How much will it be?', undefined, ['ಎಷ್ಟಾಗುತ್ತೆ', 'ಎಷ್ಟು ಆಗುತ್ತದೆ', 'ಎಷ್ಟಾಗುತ್ತದೆ']],
    ['ಎಡಕ್ಕೆ ಹೋಗಿ', 'Go left'],
    ['ಬಲಕ್ಕೆ ಹೋಗಿ', 'Go right'],
    ['ನೇರ ಹೋಗಿ', 'Go straight', undefined, ['ನೇರವಾಗಿ ಹೋಗಿ']],
    ['ಇಲ್ಲೇ ನಿಲ್ಲಿಸಿ', 'Stop right here'],
    ['ನಿಧಾನವಾಗಿ ಹೋಗಿ', 'Go slowly, please'],
    ['ಈ ಬಸ್ ಎಲ್ಲಿಗೆ ಹೋಗುತ್ತೆ?', 'Where does this bus go?', undefined, ['ಈ ಬಸ್ ಎಲ್ಲಿಗೆ ಹೋಗುತ್ತದೆ']],
    ['ಮುಂದಿನ ಸ್ಟಾಪ್ ಯಾವುದು?', 'What is the next stop?'],
  ]),
  unit('numbers', 'ಎಷ್ಟು', 'Numbers', 'Catch prices and give amounts', [
    ['ಒಂದು', 'One'], ['ಎರಡು', 'Two'], ['ಮೂರು', 'Three'], ['ನಾಲ್ಕು', 'Four'], ['ಐದು', 'Five'],
    ['ಆರು', 'Six'], ['ಏಳು', 'Seven'], ['ಎಂಟು', 'Eight'], ['ಒಂಬತ್ತು', 'Nine'], ['ಹತ್ತು', 'Ten'],
    ['ಇಪ್ಪತ್ತು', 'Twenty'], ['ಮೂವತ್ತು', 'Thirty'], ['ನಲವತ್ತು', 'Forty', undefined, ['ನಲ್ವತ್ತು']], ['ಐವತ್ತು', 'Fifty'], ['ನೂರು', 'One hundred'],
  ]),
  unit('shop', 'ಅಂಗಡಿ', 'Shops and markets', 'Ask prices and bargain', [
    ['ಇದು ಎಷ್ಟು?', 'How much is this?', undefined, ['ಇದೆಷ್ಟು']],
    ['ತುಂಬಾ ಜಾಸ್ತಿ ಆಯ್ತು', "That's too much", undefined, ['ತುಂಬಾ ಜಾಸ್ತಿ ಆಯಿತು']],
    ['ಸ್ವಲ್ಪ ಕಡಿಮೆ ಮಾಡಿ', 'Reduce it a little', undefined, ['ಸ್ವಲ್ಪ ಕಮ್ಮಿ ಮಾಡಿ']],
    ['ಒಂದು ಕೆಜಿ ಟೊಮೆಟೊ ಕೊಡಿ', 'One kilo of tomatoes, please', undefined, ['ಒಂದು ಕೆಜಿ ಟೊಮ್ಯಾಟೊ ಕೊಡಿ', 'ಒಂದು ಕೆಜಿ ಟೊಮೇಟೊ ಕೊಡಿ']],
    ['ಬೇರೆ ಬಣ್ಣ ಇದೆಯಾ?', 'Do you have another colour?', undefined, ['ಬೇರೆ ಬಣ್ಣ ಇದ್ಯಾ']],
    ['ಸುಮ್ನೆ ನೋಡ್ತಾ ಇದ್ದೀನಿ', "I'm just looking", undefined, ['ಸುಮ್ಮನೆ ನೋಡುತ್ತಿದ್ದೇನೆ', 'ಸುಮ್ಮನೆ ನೋಡ್ತಾ ಇದ್ದೀನಿ']],
    ['ಚಿಲ್ಲರೆ ಇದೆಯಾ?', 'Do you have change?', undefined, ['ಚಿಲ್ಲರೆ ಇದ್ಯಾ']],
    ['ಚಿಲ್ಲರೆ ಇಲ್ಲ', "I don't have change"],
    ['ಯುಪಿಐ ತಗೋತೀರಾ?', 'Do you take UPI?', undefined, ['ಯುಪಿಐ ತೆಗೆದುಕೊಳ್ಳುತ್ತೀರಾ', 'ಯುಪಿಐ ತಗೊಳ್ತೀರಾ']],
    ['ಚೀಲ ಬೇಡ', "I don't need a bag"],
  ]),
  unit('people', 'ಸ್ನೇಹ', 'Meeting people', 'Introduce yourself', [
    ['ನಿಮ್ಮ ಹೆಸರೇನು?', 'What is your name?', undefined, ['ನಿಮ್ಮ ಹೆಸರು ಏನು']],
    ['ನನ್ನ ಹೆಸರು ರವಿ', 'My name is Ravi', 'Put your own name at the end when you use it.'],
    ['ನೀವು ಎಲ್ಲಿಂದ ಬಂದಿದ್ದೀರಾ?', 'Where have you come from?', undefined, ['ನೀವು ಎಲ್ಲಿಂದ ಬಂದಿದ್ದೀರಿ']],
    ['ನಾನು ಬೆಂಗಳೂರಲ್ಲಿ ಇದ್ದೀನಿ', 'I live in Bengaluru', undefined, ['ನಾನು ಬೆಂಗಳೂರಿನಲ್ಲಿ ಇದ್ದೇನೆ', 'ನಾನು ಬೆಂಗಳೂರಿನಲ್ಲಿದ್ದೇನೆ', 'ನಾನು ಬೆಂಗಳೂರಲ್ಲಿದ್ದೀನಿ']],
    ['ನೀವು ಏನು ಕೆಲಸ ಮಾಡ್ತೀರಾ?', 'What work do you do?', undefined, ['ನೀವು ಏನು ಕೆಲಸ ಮಾಡುತ್ತೀರಾ', 'ನೀವು ಏನ್ ಕೆಲಸ ಮಾಡ್ತೀರಾ']],
    ['ಊಟ ಆಯ್ತಾ?', 'Have you eaten?', 'A friendly greeting as much as a question.', ['ಊಟ ಆಯಿತಾ']],
    ['ಆಯ್ತು, ನಿಮ್ಮದು?', 'Yes, and you?', 'The usual reply. Literally "done, yours?"', ['ಆಯಿತು ನಿಮ್ಮದು', 'ಆಯ್ತು ನಿಮ್ದು']],
    ['ಬನ್ನಿ, ಕೂತ್ಕೊಳ್ಳಿ', 'Come, sit down', undefined, ['ಬನ್ನಿ ಕುಳಿತುಕೊಳ್ಳಿ', 'ಬನ್ನಿ ಕೂತುಕೊಳ್ಳಿ']],
    ['ನಿಮ್ಮನ್ನ ನೋಡಿ ಸಂತೋಷ ಆಯ್ತು', 'Happy to meet you', undefined, ['ನಿಮ್ಮನ್ನು ನೋಡಿ ಸಂತೋಷ ಆಯಿತು', 'ನಿಮ್ಮನ್ನು ನೋಡಿ ಸಂತೋಷವಾಯಿತು']],
  ]),
  unit('way', 'ದಾರಿ', 'Finding your way', 'Ask for and follow directions', [
    ['ಇಲ್ಲಿ', 'Here'], ['ಅಲ್ಲಿ', 'There'],
    ['ಮೆಟ್ರೋ ಸ್ಟೇಷನ್ ಎಲ್ಲಿದೆ?', 'Where is the metro station?', undefined, ['ಮೆಟ್ರೋ ಸ್ಟೇಷನ್ ಎಲ್ಲಿ ಇದೆ']],
    ['ಶೌಚಾಲಯ ಎಲ್ಲಿದೆ?', 'Where is the toilet?', '"Toilet" and "bathroom" are understood too.', ['ಶೌಚಾಲಯ ಎಲ್ಲಿ ಇದೆ']],
    ['ಎಷ್ಟು ದೂರ?', 'How far?'],
    ['ಹತ್ತಿರ ಇದೆ', "It's nearby", undefined, ['ಹತ್ತಿರದಲ್ಲಿದೆ', 'ಹತ್ರ ಇದೆ']],
    ['ದೂರ ಇದೆ', "It's far"],
    ['ನಡ್ಕೊಂಡು ಹೋಗಬಹುದಾ?', 'Can I walk there?', undefined, ['ನಡೆದುಕೊಂಡು ಹೋಗಬಹುದಾ', 'ನಡ್ಕೊಂಡ್ ಹೋಗ್ಬಹುದಾ']],
    ['ದಾರಿ ತೋರಿಸಿ', 'Please show me the way'],
  ]),
  unit('time', 'ಸಮಯ', 'Time and plans', 'Fix when to meet', [
    ['ಇವತ್ತು', 'Today'], ['ನಾಳೆ', 'Tomorrow'], ['ನಿನ್ನೆ', 'Yesterday'], ['ಈಗ', 'Now'], ['ಆಮೇಲೆ', 'Later'],
    ['ಟೈಮ್ ಎಷ್ಟು?', 'What time is it?', undefined, ['ಟೈಮ್ ಎಷ್ಟಾಯ್ತು', 'ಸಮಯ ಎಷ್ಟು']],
    ['ನಾಳೆ ಸಿಗೋಣ', "Let's meet tomorrow"],
    ['ಎಷ್ಟೊತ್ತಿಗೆ ಬರ್ತೀರಾ?', 'What time will you come?', undefined, ['ಎಷ್ಟು ಹೊತ್ತಿಗೆ ಬರುತ್ತೀರಾ', 'ಎಷ್ಟೊತ್ತಿಗೆ ಬರುತ್ತೀರಾ']],
    ['ಐದು ನಿಮಿಷದಲ್ಲಿ ಬರ್ತೀನಿ', "I'll come in five minutes", undefined, ['ಐದು ನಿಮಿಷದಲ್ಲಿ ಬರುತ್ತೇನೆ']],
    ['ಸ್ವಲ್ಪ ಇರಿ', 'Wait a moment'],
  ]),
  unit('home', 'ಮನೆ', 'Around the house', 'Talk to help, neighbours and delivery', [
    ['ಯಾರು?', 'Who is it?'],
    ['ಒಳಗೆ ಬನ್ನಿ', 'Come in'],
    ['ಬಾಗಿಲು ಹಾಕಿ', 'Close the door, please'],
    ['ನೀರು ಬರ್ತಾ ಇಲ್ಲ', "There's no water coming", undefined, ['ನೀರು ಬರುತ್ತಿಲ್ಲ', 'ನೀರು ಬರ್ತಿಲ್ಲ']],
    ['ಕರೆಂಟ್ ಹೋಗಿದೆ', "The power's gone"],
    ['ಗ್ಯಾಸ್ ಖಾಲಿ ಆಗಿದೆ', 'The gas has run out', undefined, ['ಗ್ಯಾಸ್ ಖಾಲಿಯಾಗಿದೆ']],
    ['ಇದನ್ನ ಕ್ಲೀನ್ ಮಾಡಿ', 'Please clean this', undefined, ['ಇದನ್ನು ಕ್ಲೀನ್ ಮಾಡಿ']],
    ['ಪಾರ್ಸೆಲ್ ಗೇಟ್ ಹತ್ತಿರ ಇಡಿ', 'Leave the parcel near the gate', undefined, ['ಪಾರ್ಸೆಲ್ ಗೇಟ್ ಹತ್ರ ಇಡಿ']],
    ['ನಾಳೆ ಬೇಗ ಬನ್ನಿ', 'Come early tomorrow'],
  ]),
  unit('health', 'ಆರೋಗ್ಯ', 'Health and emergencies', 'Get help fast', [
    ['ನಂಗೆ ಹುಷಾರಿಲ್ಲ', "I'm not well", undefined, ['ನನಗೆ ಹುಷಾರಿಲ್ಲ', 'ನನಗೆ ಹುಷಾರು ಇಲ್ಲ']],
    ['ಡಾಕ್ಟರ್ ಬೇಕು', 'I need a doctor'],
    ['ಜ್ವರ ಇದೆ', 'I have a fever'],
    ['ತಲೆ ನೋವು', 'Headache', undefined, ['ತಲೆನೋವು']],
    ['ಇಲ್ಲಿ ನೋವಿದೆ', 'It hurts here', undefined, ['ಇಲ್ಲಿ ನೋವು ಇದೆ']],
    ['ಆಸ್ಪತ್ರೆ ಎಲ್ಲಿದೆ?', 'Where is the hospital?', undefined, ['ಆಸ್ಪತ್ರೆ ಎಲ್ಲಿ ಇದೆ']],
    ['ಆಂಬ್ಯುಲೆನ್ಸ್ ಕರೆಯಿರಿ', 'Call an ambulance', undefined, ['ಆಂಬುಲೆನ್ಸ್ ಕರೆಯಿರಿ', 'ಆಂಬ್ಯುಲೆನ್ಸ್ ಕರೀರಿ']],
    ['ಪೊಲೀಸ್ ಕರೆಯಿರಿ', 'Call the police', undefined, ['ಪೊಲೀಸರನ್ನು ಕರೆಯಿರಿ', 'ಪೋಲಿಸ್ ಕರೆಯಿರಿ']],
    ['ನನ್ನ ಫೋನ್ ಕಳೆದುಹೋಗಿದೆ', 'My phone is lost', undefined, ['ನನ್ನ ಫೋನ್ ಕಳೆದ್ಹೋಗಿದೆ']],
  ]),
  unit('chat', 'ಹರಟೆ', 'Small talk', 'Sound relaxed with friends', [
    ['ಏನ್ ಸಮಾಚಾರ?', "What's up?", undefined, ['ಏನು ಸಮಾಚಾರ']],
    ['ಪರವಾಗಿಲ್ಲ', "No problem, it's fine"],
    ['ನಿಜವಾಗ್ಲೂ?', 'Really?', undefined, ['ನಿಜವಾಗಲೂ', 'ನಿಜವಾಗಿಯೂ']],
    ['ತುಂಬಾ ಮಳೆ ಬರ್ತಾ ಇದೆ', "It's raining a lot", undefined, ['ತುಂಬಾ ಮಳೆ ಬರುತ್ತಿದೆ', 'ತುಂಬಾ ಮಳೆ ಬರ್ತಿದೆ']],
    ['ತುಂಬಾ ಟ್ರಾಫಿಕ್ ಇದೆ', "There's a lot of traffic"],
    ['ನಂಗೆ ತುಂಬಾ ಇಷ್ಟ ಆಯ್ತು', 'I liked it a lot', undefined, ['ನನಗೆ ತುಂಬಾ ಇಷ್ಟ ಆಯಿತು', 'ನನಗೆ ತುಂಬಾ ಇಷ್ಟವಾಯಿತು']],
    ['ಚಿಂತೆ ಮಾಡ್ಬೇಡಿ', "Don't worry", undefined, ['ಚಿಂತೆ ಮಾಡಬೇಡಿ']],
    ['ಹೋಗೋಣ್ವಾ?', 'Shall we go?', undefined, ['ಹೋಗೋಣವಾ', 'ಹೋಗೋಣವೇ']],
    ['ಮತ್ತೆ ಸಿಗೋಣ', "Let's meet again"],
  ]),
];

export const ALL = UNITS.flatMap((u) => u.phrases);
export const byId = new Map(ALL.map((p) => [p.id, p]));

const LESSON_SIZE = 5;
/** Split a unit into short lessons, avoiding a leftover lesson of one phrase. */
export function lessons(u: Unit): Phrase[][] {
  const count = Math.max(1, Math.round(u.phrases.length / LESSON_SIZE));
  const size = Math.ceil(u.phrases.length / count);
  return Array.from({ length: count }, (_, i) => u.phrases.slice(i * size, (i + 1) * size));
}

// ---------- Sentence patterns ----------
export interface Noun { kn: string; en: string; kinds: string }
/** kinds: o = something you can order, buy or ask for; p = place; b = both make sense */
export const NOUNS: Noun[] = [
  { kn: 'ನೀರು', en: 'water', kinds: 'o' },
  { kn: 'ಕಾಫಿ', en: 'coffee', kinds: 'o' },
  { kn: 'ಟೀ', en: 'tea', kinds: 'o' },
  { kn: 'ಊಟ', en: 'a meal', kinds: 'o' },
  { kn: 'ಹಾಲು', en: 'milk', kinds: 'o' },
  { kn: 'ಹಣ್ಣು', en: 'fruit', kinds: 'o' },
  { kn: 'ತರಕಾರಿ', en: 'vegetables', kinds: 'o' },
  { kn: 'ಔಷಧಿ', en: 'medicine', kinds: 'o' },
  { kn: 'ಟಿಕೆಟ್', en: 'a ticket', kinds: 'o' },
  { kn: 'ಅಂಗಡಿ', en: 'the shop', kinds: 'p' },
  { kn: 'ಆಸ್ಪತ್ರೆ', en: 'the hospital', kinds: 'p' },
  { kn: 'ಬಸ್ ಸ್ಟಾಪ್', en: 'the bus stop', kinds: 'p' },
  { kn: 'ದೇವಸ್ಥಾನ', en: 'the temple', kinds: 'p' },
  { kn: 'ಹೋಟೆಲ್', en: 'the restaurant', kinds: 'p' },
  { kn: 'ಎಟಿಎಂ', en: 'the ATM', kinds: 'p' },
];
export interface Pattern { id: string; before: string; after: string; en: (n: string) => string; kind: 'o' | 'p'; hint: string; also?: (n: string) => string[] }
const bare = (n: string) => n.replace(/^(a|the) /, '');
export const PATTERNS: Pattern[] = [
  { id: 'want', before: 'ನಂಗೆ', after: 'ಬೇಕು', kind: 'o', en: (n) => `I want ${n}`, hint: 'ಬೇಕು means "want" or "need". It never changes.', also: (n) => [`ನನಗೆ ${n} ಬೇಕು`] },
  { id: 'nowant', before: 'ನಂಗೆ', after: 'ಬೇಡ', kind: 'o', en: (n) => `I don't want ${n}`, hint: 'ಬೇಡ is the opposite of ಬೇಕು.', also: (n) => [`ನನಗೆ ${n} ಬೇಡ`] },
  { id: 'give', before: '', after: 'ಕೊಡಿ', kind: 'o', en: (n) => `Please give me ${n}`, hint: 'ಕೊಡಿ is a polite request, so no extra "please" is needed.' },
  { id: 'have', before: '', after: 'ಇದೆಯಾ?', kind: 'o', en: (n) => `Do you have ${n}?`, hint: 'ಇದೆ is "there is". The final ಯಾ turns it into a question.', also: (n) => [`${n} ಇದ್ಯಾ`] },
  { id: 'price', before: '', after: 'ಎಷ್ಟು?', kind: 'o', en: (n) => `How much is ${bare(n)}?`, hint: 'ಎಷ್ಟು asks "how much".' },
  { id: 'where', before: '', after: 'ಎಲ್ಲಿದೆ?', kind: 'p', en: (n) => `Where is ${n}?`, hint: 'ಎಲ್ಲಿ is "where" and ಇದೆ is "is", joined together.', also: (n) => [`${n} ಎಲ್ಲಿ ಇದೆ`] },
];

// ---------- Sounds and letters ----------
export interface Pair { title: string; how: string; a: [string, string]; b: [string, string] }
export const PAIRS: Pair[] = [
  { title: 'Short a or long ā', how: 'Hold ā for twice as long.', a: ['ಬಲ', 'right side, strength'], b: ['ಬಾಲ', 'tail'] },
  { title: 'Short o or long ō', how: 'Same mouth shape, held twice as long.', a: ['ಕೊಡು', 'give'], b: ['ಕೋಡು', 'horn'] },
  { title: 'Single t or double tt', how: 'For a double, stop your breath for a beat, then release.', a: ['ಕತೆ', 'story'], b: ['ಕತ್ತೆ', 'donkey'] },
  { title: 'Flat n or curled N', how: 'For N, curl your tongue tip back to the roof of your mouth.', a: ['ಅನ್ನ', 'cooked rice'], b: ['ಅಣ್ಣ', 'elder brother'] },
  { title: 'Flat l or curled L', how: 'For L, curl your tongue tip back and let it flap forward.', a: ['ಹಲ್ಲಿ', 'lizard'], b: ['ಹಳ್ಳಿ', 'village'] },
  { title: 'Flat d or curled D', how: 'For d, touch the back of your top teeth. For D, curl back.', a: ['ಕಾದು', 'having waited'], b: ['ಕಾಡು', 'forest'] },
  { title: 'Flat t or curled T', how: 'For t, touch the back of your top teeth. For T, curl back.', a: ['ಹತ್ತಿ', 'cotton'], b: ['ಹಟ್ಟಿ', 'hamlet'] },
];

export const VOWEL_CHART: [string, string, string][] = [
  ['ಅ', 'ಅಮ್ಮ', 'mother'], ['ಆ', 'ಆನೆ', 'elephant'], ['ಇ', 'ಇಲಿ', 'mouse'], ['ಈ', 'ಈರುಳ್ಳಿ', 'onion'],
  ['ಉ', 'ಉಪ್ಪು', 'salt'], ['ಊ', 'ಊಟ', 'meal'], ['ಋ', 'ಋತು', 'season'], ['ಎ', 'ಎಲೆ', 'leaf'],
  ['ಏ', 'ಏಣಿ', 'ladder'], ['ಐ', 'ಐದು', 'five'], ['ಒ', 'ಒಂಟೆ', 'camel'], ['ಓ', 'ಓದು', 'read'], ['ಔ', 'ಔಷಧಿ', 'medicine'],
];
export const CONSONANT_CHART: [string, string, string][] = [
  ['ಕ', 'ಕಣ್ಣು', 'eye'], ['ಖ', 'ಖಾಲಿ', 'empty'], ['ಗ', 'ಗಂಟೆ', 'bell, hour'], ['ಘ', 'ಘಟನೆ', 'incident'],
  ['ಚ', 'ಚಮಚ', 'spoon'], ['ಛ', 'ಛತ್ರಿ', 'umbrella'], ['ಜ', 'ಜನ', 'people'], ['ಝ', 'ಝರಿ', 'stream'],
  ['ಟ', 'ಟೋಪಿ', 'cap'], ['ಠ', 'ಪಾಠ', 'lesson'], ['ಡ', 'ಡಬ್ಬಿ', 'small box'], ['ಢ', 'ಢಕ್ಕೆ', 'drum'], ['ಣ', 'ಹಣ', 'money'],
  ['ತ', 'ತಲೆ', 'head'], ['ಥ', 'ರಥ', 'chariot'], ['ದ', 'ದಾರಿ', 'way'], ['ಧ', 'ಧೂಳು', 'dust'], ['ನ', 'ನಾಯಿ', 'dog'],
  ['ಪ', 'ಪುಸ್ತಕ', 'book'], ['ಫ', 'ಫಲ', 'fruit, result'], ['ಬ', 'ಬೆಕ್ಕು', 'cat'], ['ಭ', 'ಭಾಷೆ', 'language'], ['ಮ', 'ಮನೆ', 'house'],
  ['ಯ', 'ಯಾರು', 'who'], ['ರ', 'ರಸ್ತೆ', 'road'], ['ಲ', 'ಲೋಟ', 'tumbler'], ['ವ', 'ವಾರ', 'week'],
  ['ಶ', 'ಶಾಲೆ', 'school'], ['ಷ', 'ವರ್ಷ', 'year'], ['ಸ', 'ಸೂರ್ಯ', 'sun'], ['ಹ', 'ಹಾಲು', 'milk'], ['ಳ', 'ಬೆಳಕು', 'light'],
];
