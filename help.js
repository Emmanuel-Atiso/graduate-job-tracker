'use strict';

/* The words used in "Help with this step". There is one guide for each stage.
   To change the advice, edit the text here. Keep each step's "id" the same,
   because people's saved ticks use it. */

const GUIDES = {
  saved: {
    button: 'CV and applying', title: 'Get your application ready',
    intro: 'A CV made for this job beats one sent to every job.',
    steps: [
      ['read', 'Underline the skills the advert asks for most.'],
      ['match', 'Put your best matching projects and experience near the top of your CV.'],
      ['proof', 'Show what you did and what happened, not just a list of duties. Only include what’s true.'],
      ['code', 'For a tech job, link to your GitHub and two or three projects that you can explain.'],
      ['why', 'In your cover letter, say why you want this job at this company.'],
      ['check', 'Ask someone to check it for mistakes, then test every link.']
    ],
    links: [
      ['How to write a CV', 'National Careers Service', 'https://nationalcareers.service.gov.uk/careers-advice/cv-sections'],
      ['How to write a cover letter', 'National Careers Service', 'https://nationalcareers.service.gov.uk/careers-advice/covering-letter'],
      ['Graduate technical CV template', 'targetjobs', 'https://targetjobs.co.uk/careers-advice/information-technology/tips-graduate-technical-cv-template-and-advice']
    ]
  },
  applied: {
    button: 'Following up', title: 'Follow up politely',
    intro: 'If the advert gives a reply date, wait until it has passed. Otherwise, about two weeks is reasonable.',
    steps: [
      ['keep', 'Save a copy of the advert and the CV you sent, because adverts disappear.'],
      ['spam', 'Check your junk folder for replies and test invites.'],
      ['send', 'Send one short, friendly message.'],
      ['next', 'Keep applying for other jobs while you wait.']
    ],
    email: (role, company) => `Subject: My application for ${role}\n\nHello,\n\nI recently applied for the ${role} role at ${company}. I’m still very interested, and I wondered if you could tell me when you expect to contact applicants.\n\nPlease let me know if you need anything else from me.\n\nThank you,\n[Your name]`,
    links: [['Stand out on LinkedIn', 'National Careers Service', 'https://nationalcareers.service.gov.uk/careers-advice/create-a-linkedin-profile']]
  },
  test: {
    button: 'Coding and tests', title: 'Prepare for the test',
    intro: 'Short, regular practice helps more than one long night.',
    steps: [
      ['format', 'Find out the time limit, the programming languages and whether you can look things up.'],
      ['rules', 'Check the rules on using AI tools, and follow them.'],
      ['practise', 'Practise in the language you know best.'],
      ['aloud', 'Say your plan aloud before you write any code.'],
      ['edges', 'Test empty, very large and unexpected inputs.'],
      ['adjust', 'If you’re disabled and need a change, such as extra time, ask before the test.']
    ],
    questionTitle: 'Practice task',
    questions: [
      ['Count how many times each word appears in a sentence.', 'Go through the words once and keep each count in an object, map or dictionary.'],
      ['Check whether a word reads the same backwards.', 'Compare the first and last letters, then move inwards. What about capitals and spaces?'],
      ['Find the first number in a list that appears twice.', 'A set can remember the numbers you’ve already seen.'],
      ['Join two sorted lists into one sorted list.', 'Keep a position in each list and take the smaller value each time.'],
      ['Check that every opening bracket in some text has a matching closing bracket.', 'Add opening brackets to a stack. Take one off when you meet a closing bracket.'],
      ['Write a query showing each customer and how many orders they’ve made, including customers with none.', 'Think about LEFT JOIN, GROUP BY and COUNT.']
    ],
    links: [
      ['Free coding exercises', 'Exercism', 'https://exercism.org/'],
      ['Free coding lessons', 'freeCodeCamp', 'https://www.freecodecamp.org/'],
      ['Psychometric tests', 'National Careers Service', 'https://nationalcareers.service.gov.uk/careers-advice/how-to-prepare-for-psychometric-tests']
    ]
  },
  interview: {
    button: 'Interview practice', title: 'Get ready for the interview',
    intro: 'Use STAR for examples: the Situation, your Task, the Action you took and the Result.',
    steps: [
      ['details', 'Check the time, place or video link, and who you’ll meet.'],
      ['company', 'Learn what the company does and who its customers are.'],
      ['stories', 'Prepare four STAR examples from your projects, work or studies.'],
      ['project', 'Practise explaining one project: the problem, your choices and what you’d improve.'],
      ['ask', 'Write down two questions to ask them.'],
      ['adjust', 'If you’re disabled and need a change to the interview, ask as early as you can.']
    ],
    questionTitle: 'Practice question',
    questions: [
      ['Tell me about yourself.', 'Keep it to about a minute: what you’ve done, what you’re good at and why this job is next.'],
      ['Tell me about a problem you solved.', 'Spend most of your answer on the actions you took yourself.'],
      ['Tell me about a time you worked with a difficult person or customer.', 'Stay fair to them. Show how you listened and what changed.'],
      ['Explain one of your projects to someone who doesn’t code.', 'Start with who it helps. Leave the technology until last.'],
      ['What would you do if you got stuck on a task?', 'Say what you’d try, how long for and how you’d ask for help.'],
      ['Tell me about a mistake you made.', 'Choose a real one. Say how you fixed it and what you do differently now.'],
      ['Why do you want to work here?', 'Link something specific about the company to something you want to do or learn.']
    ],
    links: [
      ['The STAR method', 'National Careers Service', 'https://nationalcareers.service.gov.uk/careers-advice/interview-advice/the-star-method'],
      ['Common interview questions', 'National Careers Service', 'https://nationalcareers.service.gov.uk/careers-advice/top-10-interview-questions'],
      ['Asking for adjustments', 'Scope', 'https://www.scope.org.uk/advice-and-support/ask-for-adjustments-at-interview']
    ]
  },
  offer: {
    button: 'Checking an offer', title: 'Check the offer before you accept',
    intro: 'Well done! Thank them, and ask when they need your answer.',
    steps: [
      ['written', 'Ask for the offer and main terms in writing.'],
      ['terms', 'Check the pay, hours, location, start date, holiday and notice period.'],
      ['tie', 'Look for training costs you’d have to repay if you left.'],
      ['conditions', 'Check whether it depends on references or other checks.'],
      ['notice', 'Wait for an unconditional offer before you give notice at your current job.']
    ],
    links: [['Your rights with job offers', 'GOV.UK', 'https://www.gov.uk/job-offers-your-rights']]
  },
  closed: {
    button: 'After a no', title: 'Learn from it and keep going',
    intro: 'A no is disappointing, and it happens to most people looking for work. It’s fine to take a break first.',
    steps: [
      ['feedback', 'Ask for feedback, especially after a test or an interview.'],
      ['notes', 'Write down the questions you were asked.'],
      ['one', 'Choose one thing to improve next time.'],
      ['support', 'Ask your university careers service for help. Many still support recent graduates.']
    ],
    email: (role, company) => `Subject: Feedback on my application for ${role}\n\nHello,\n\nThank you for letting me know about the ${role} role at ${company}. I’d be grateful for any feedback that could help with my future applications.\n\nThank you for your time,\n[Your name]`,
    links: [
      ['How to deal with setbacks', 'National Careers Service', 'https://nationalcareers.service.gov.uk/careers-advice/how-to-bounce-back-in-a-tough-jobs-market'],
      ['Speak to a careers adviser', 'National Careers Service', 'https://nationalcareers.service.gov.uk/']
    ]
  }
};
