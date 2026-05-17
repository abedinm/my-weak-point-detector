import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Brain,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react'
import './App.css'

const STORAGE_KEY = 'weak-point-detector-progress'

const subtopicSeeds = [
  {
    name: 'Core vocabulary',
    skill: 'recognizing the key terms and their exact meaning',
    explanation:
      'Start by defining the main words in plain language. If a term feels vague, your answer will usually drift.',
  },
  {
    name: 'Concept link',
    skill: 'connecting causes, effects, and relationships',
    explanation:
      'Most exam questions reward links. Practice saying because, therefore, and however between ideas.',
  },
  {
    name: 'Process steps',
    skill: 'placing steps in the correct order',
    explanation:
      'Processes become easier when you write them as a numbered chain from trigger to result.',
  },
  {
    name: 'Application',
    skill: 'using the idea in a new example',
    explanation:
      'Application questions test transfer. Ask what changes and what stays the same in a new situation.',
  },
  {
    name: 'Exam wording',
    skill: 'matching the answer to the command word',
    explanation:
      'Describe, explain, compare, and evaluate all ask for different shapes of answers. Spot the command first.',
  },
]

const questionTemplates = [
  {
    prompt: ({ subject, topic, subtopic }) =>
      `In ${subject}, which answer best shows strong ${subtopic.skill} for ${topic}?`,
    options: ({ topic }) => [
      `Use the key term, define it simply, then connect it to ${topic}.`,
      `Write every fact you remember, even if it is not connected.`,
      `Skip definitions and only give a final answer.`,
      `Memorize one sentence and use it for every question.`,
    ],
    answer: 0,
    feedback: 'Strong answers define the idea and connect it directly to the topic.',
  },
  {
    prompt: ({ topic, subtopic }) => `What is the best first move when a ${topic} question tests ${subtopic.name.toLowerCase()}?`,
    options: () => [
      'Underline the command word and identify what the question is really asking.',
      'Start writing immediately so the answer looks longer.',
      'Only copy phrases from the notes.',
      'Ignore examples because they are not part of theory.',
    ],
    answer: 0,
    feedback: 'The command word tells you the answer shape before you begin writing.',
  },
  {
    prompt: ({ topic }) => `Which revision activity will reveal a weak point in ${topic} fastest?`,
    options: () => [
      'Answer a short question, check it, and name the exact missing step.',
      'Reread the whole chapter silently for an hour.',
      'Highlight everything in the same color.',
      'Avoid practice until the topic feels perfect.',
    ],
    answer: 0,
    feedback: 'Short checked practice exposes the missing skill more clearly than rereading.',
  },
  {
    prompt: ({ topic, subtopic }) => `A student knows facts about ${topic} but loses marks on ${subtopic.name.toLowerCase()}. What should they add?`,
    options: () => [
      'A clear link sentence that explains why the fact matters.',
      'More decoration and longer introductions.',
      'Only bullet points with no explanation.',
      'A completely different topic.',
    ],
    answer: 0,
    feedback: 'The missing marks often come from weak explanation, not missing facts.',
  },
  {
    prompt: ({ topic }) => `Which sentence is the most exam-ready explanation for ${topic}?`,
    options: ({ topic }) => [
      `${topic} matters because it changes the result, so the answer should show the cause and effect.`,
      `${topic} is important and good and should be learned.`,
      `I think ${topic} is somewhere in the notes.`,
      `${topic} is hard, so I will skip the details.`,
    ],
    answer: 0,
    feedback: 'Exam-ready explanations show a cause, an effect, and the link between them.',
  },
]

function normalizeText(value, fallback) {
  const clean = value.trim().replace(/\s+/g, ' ')
  return clean || fallback
}

function buildQuiz(subjectInput, topicInput) {
  const subject = normalizeText(subjectInput, 'General Studies')
  const topic = normalizeText(topicInput, 'the selected topic')

  return subtopicSeeds.map((subtopic, index) => {
    const template = questionTemplates[index % questionTemplates.length]
    return {
      id: `${topic}-${subtopic.name}-${index}`,
      subtopic,
      prompt: template.prompt({ subject, topic, subtopic }),
      options: template.options({ subject, topic, subtopic }),
      answer: template.answer,
      feedback: template.feedback,
    }
  })
}

function buildPracticeQuestion(topic, weakPoint, index) {
  const prompts = [
    `Explain ${topic} in three simple steps, focusing on ${weakPoint.name.toLowerCase()}.`,
    `Create one example of ${topic} and label where ${weakPoint.name.toLowerCase()} appears.`,
    `Write a two-sentence exam answer about ${topic} using a cause-and-effect link.`,
  ]

  return prompts[index % prompts.length]
}

function getInitialProgress() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : []
  } catch {
    return []
  }
}

export default function App() {
  const [subject, setSubject] = useState('Biology')
  const [topic, setTopic] = useState('Photosynthesis')
  const [quiz, setQuiz] = useState(() => buildQuiz('Biology', 'Photosynthesis'))
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [activePractice, setActivePractice] = useState(0)
  const [progress, setProgress] = useState(getInitialProgress)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress.slice(0, 8)))
  }, [progress])

  const score = useMemo(() => {
    return quiz.reduce((total, question) => total + (answers[question.id] === question.answer ? 1 : 0), 0)
  }, [answers, quiz])

  const weakPoints = useMemo(() => {
    if (!submitted) return []
    return quiz.filter((question) => answers[question.id] !== question.answer).map((question) => question.subtopic)
  }, [answers, quiz, submitted])

  const masteredCount = quiz.length - weakPoints.length
  const percent = Math.round((score / quiz.length) * 100)

  function generateDiagnostic() {
    setQuiz(buildQuiz(subject, topic))
    setAnswers({})
    setSubmitted(false)
    setActivePractice(0)
  }

  function submitQuiz() {
    setSubmitted(true)
    const record = {
      id: Date.now(),
      subject: normalizeText(subject, 'General Studies'),
      topic: normalizeText(topic, 'selected topic'),
      score: Math.round((score / quiz.length) * 100),
      weak: quiz.filter((question) => answers[question.id] !== question.answer).length,
    }
    setProgress((current) => [record, ...current].slice(0, 8))
  }

  function resetProgress() {
    setProgress([])
  }

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div className="hero-copy">
          <div className="eyebrow">
            <Brain size={18} />
            Smart revision lab
          </div>
          <h1>My Weak Point Detector</h1>
          <p>
            Turn any subject and topic into a quick diagnostic quiz, find the exact weak subtopics, then follow a
            focused revision plan with practice prompts.
          </p>
        </div>
        <div className="hero-stats" aria-label="Current diagnostic status">
          <div>
            <span>{submitted ? `${percent}%` : 'Ready'}</span>
            <small>{submitted ? 'latest score' : 'diagnostic'}</small>
          </div>
          <div>
            <span>{submitted ? masteredCount : quiz.length}</span>
            <small>{submitted ? 'secure areas' : 'questions'}</small>
          </div>
          <div>
            <span>{progress.length}</span>
            <small>saved attempts</small>
          </div>
        </div>
      </section>

      <section className="setup-grid" aria-label="Diagnostic setup">
        <label>
          Subject
          <input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="e.g. Physics" />
        </label>
        <label>
          Topic
          <input value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="e.g. Forces" />
        </label>
        <button className="primary-action" onClick={generateDiagnostic}>
          <Sparkles size={18} />
          Generate quiz
        </button>
      </section>

      <section className="content-grid">
        <div className="quiz-panel">
          <div className="section-title">
            <ClipboardList size={20} />
            <h2>Diagnostic Quiz</h2>
          </div>
          <div className="question-stack">
            {quiz.map((question, index) => {
              const selected = answers[question.id]
              const isCorrect = selected === question.answer

              return (
                <article className="question-card" key={question.id}>
                  <div className="question-topline">
                    <span>Question {index + 1}</span>
                    <strong>{question.subtopic.name}</strong>
                  </div>
                  <h3>{question.prompt}</h3>
                  <div className="option-grid">
                    {question.options.map((option, optionIndex) => {
                      const active = selected === optionIndex
                      const revealCorrect = submitted && optionIndex === question.answer
                      const revealWrong = submitted && active && !isCorrect

                      return (
                        <button
                          className={`option-button ${active ? 'selected' : ''} ${revealCorrect ? 'correct' : ''} ${
                            revealWrong ? 'wrong' : ''
                          }`}
                          key={option}
                          onClick={() => setAnswers((current) => ({ ...current, [question.id]: optionIndex }))}
                        >
                          <span>{String.fromCharCode(65 + optionIndex)}</span>
                          {option}
                        </button>
                      )
                    })}
                  </div>
                  {submitted && (
                    <p className={`feedback ${isCorrect ? 'good' : 'needs-work'}`}>
                      {isCorrect ? <CheckCircle2 size={17} /> : <CircleAlert size={17} />}
                      {question.feedback}
                    </p>
                  )}
                </article>
              )
            })}
          </div>
          <button className="submit-button" disabled={Object.keys(answers).length < quiz.length} onClick={submitQuiz}>
            Evaluate answers
            <ArrowRight size={18} />
          </button>
        </div>

        <aside className="result-rail">
          <section className="score-card">
            <div className="section-title">
              <Target size={20} />
              <h2>Weak Points</h2>
            </div>
            {!submitted ? (
              <p className="quiet-text">Answer all questions to unlock your weak-point map.</p>
            ) : weakPoints.length === 0 ? (
              <div className="success-block">
                <CheckCircle2 size={26} />
                <strong>No weak point detected</strong>
                <span>Keep practicing with harder examples.</span>
              </div>
            ) : (
              <div className="weak-list">
                {weakPoints.map((weakPoint, index) => (
                  <button
                    className={activePractice === index ? 'weak-pill active' : 'weak-pill'}
                    key={weakPoint.name}
                    onClick={() => setActivePractice(index)}
                  >
                    {weakPoint.name}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="plan-card">
            <div className="section-title">
              <BookOpenCheck size={20} />
              <h2>Revision Plan</h2>
            </div>
            {!submitted ? (
              <ol className="plan-list">
                <li>Take the diagnostic quiz.</li>
                <li>Review missed subtopics.</li>
                <li>Practice the targeted prompts.</li>
              </ol>
            ) : (
              <ol className="plan-list">
                {(weakPoints.length ? weakPoints : subtopicSeeds.slice(0, 3)).map((weakPoint, index) => (
                  <li key={weakPoint.name}>
                    <strong>Day {index + 1}: {weakPoint.name}</strong>
                    <span>{weakPoint.explanation}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="practice-card">
            <div className="section-title">
              <Sparkles size={20} />
              <h2>Practice</h2>
            </div>
            {submitted && weakPoints.length > 0 ? (
              <>
                <p>{buildPracticeQuestion(normalizeText(topic, 'the topic'), weakPoints[activePractice], activePractice)}</p>
                <div className="mini-explain">
                  <strong>Simple explanation</strong>
                  <span>{weakPoints[activePractice].explanation}</span>
                </div>
              </>
            ) : (
              <p className="quiet-text">Practice prompts will appear after your first evaluation.</p>
            )}
          </section>
        </aside>
      </section>

      <section className="progress-panel">
        <div className="section-title">
          <BarChart3 size={20} />
          <h2>Progress Tracking</h2>
        </div>
        {progress.length === 0 ? (
          <p className="quiet-text">Your latest attempts will be saved on this device.</p>
        ) : (
          <div className="progress-list">
            {progress.map((item) => (
              <article className="progress-item" key={item.id}>
                <div>
                  <strong>{item.topic}</strong>
                  <span>{item.subject}</span>
                </div>
                <div className="meter" aria-label={`${item.score}% score`}>
                  <span style={{ width: `${item.score}%` }} />
                </div>
                <b>{item.score}%</b>
                <small>{item.weak} weak</small>
              </article>
            ))}
          </div>
        )}
        <button className="ghost-button" onClick={resetProgress}>
          <RotateCcw size={17} />
          Reset progress
        </button>
      </section>
    </main>
  )
}
