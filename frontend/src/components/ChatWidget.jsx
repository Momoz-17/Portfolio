import {
  useState,
  useRef,
  useEffect
} from 'react';

import {
  MessageCircle,
  RotateCcw,
  Send,
  X
} from 'lucide-react';


// ====================================
// API CONFIGURATION
// ====================================

const base = import.meta.env.DEV

  ? 'http://127.0.0.1:5000'

  : (
      import.meta.env.VITE_API_BASE_URL ||
      'https://mohit-portfolio-backend.onrender.com'
    );


const api = base.replace(/\/$/, '') + '/api/chat';

const key = 'mohit-chat';


// ====================================
// RESTORE SAVED SESSION
// ====================================

function restore() {

  try {

    const item = JSON.parse(
      localStorage.getItem(key)
    );

    if (item?.expires > Date.now()) {

      return item.id;

    }

    localStorage.removeItem(key);

  } catch {

    return null;

  }

  return null;

}


// ====================================
// CHAT WIDGET COMPONENT
// ====================================

export default function ChatWidget() {

  const [open, setOpen] = useState(false);

  const [job, setJob] = useState(false);

  const [messages, setMessages] = useState([]);

  const [input, setInput] = useState('');

  const [busy, setBusy] = useState(false);

  const [status, setStatus] = useState('');

  const [initial] = useState(restore);

  const [remember, setRemember] = useState(
    Boolean(initial)
  );


  const session = useRef(initial);

  const log = useRef(null);



  // ====================================
  // AUTO-SCROLL MESSAGES
  // ====================================

  useEffect(() => {

    if (log.current) {

      log.current.scrollTop =
        log.current.scrollHeight;

    }

  }, [messages, status, open]);



  // ====================================
  // RESET CHAT AND MEMORY
  // ====================================

  async function reset() {

    setBusy(true);

    try {

      if (session.current) {

        const response = await fetch(

          api + '/forget',

          {

            method: 'POST',

            headers: {
              'Content-Type': 'application/json'
            },

            body: JSON.stringify({
              sessionId: session.current
            }),

            signal: AbortSignal.timeout(8000)

          }

        );


        if (!response.ok) {

          throw Error();

        }

      }


      localStorage.removeItem(key);

      session.current = null;

      setRemember(false);

      setMessages([]);

      setInput('');

      setStatus('');


    } catch {

      setStatus(
        'Could not clear saved topics. Retry.'
      );

    } finally {

      setBusy(false);

    }

  }



  // ====================================
  // SEND MESSAGE
  // ====================================

  async function send(value) {

    const message = value.trim();


    if (!message || busy) {

      return;

    }


    setBusy(true);

    setInput('');

    setStatus('Connecting…');



    // Add user message and empty AI response

    setMessages(old => [

      ...old,

      {

        user: true,

        text: job
          ? 'Compare job requirements'
          : message

      },

      {

        text: ''

      }

    ]);



    // Update the latest AI response

    const update = (text, links = []) =>

      setMessages(old => [

        ...old.slice(0, -1),

        {

          text,

          links

        }

      ]);



    try {

      const response = await fetch(api, {

        method: 'POST',

        headers: {

          'Content-Type': 'application/json',

          Accept: 'application/x-ndjson'

        },


        body: JSON.stringify({

          message,

          // Automatically detect the visitor's language
          locale: 'auto',

          remember,

          mode: job ? 'job' : 'chat',

          sessionId: session.current

        }),


        signal: AbortSignal.timeout(60000)

      });



      // ====================================
      // HANDLE API ERRORS
      // ====================================

      if (!response.ok) {

        const error = await response.json();

        update(
          error.error || 'Chat unavailable.'
        );

        return;

      }



      // Verify streaming response format

      if (

        !response.headers
          .get('content-type')
          ?.includes('ndjson')

      ) {

        update(
          'The updated chat backend is not running.'
        );

        return;

      }



      // ====================================
      // READ STREAMING RESPONSE
      // ====================================

      const reader = response.body

        .pipeThrough(
          new TextDecoderStream()
        )

        .getReader();


      let buffer = '';

      let reply = '';

      let complete = false;



      while (true) {

        const part = await reader.read();


        if (part.done) {

          break;

        }


        const lines = (

          buffer +

          part.value

        ).split('\n');


        buffer = lines.pop();



        for (const line of lines.filter(Boolean)) {

          const event = JSON.parse(line);



          // Handle streaming errors

          if (event.error) {

            throw Error();

          }



          // Store current conversation session

          if (event.sessionId) {

            session.current = event.sessionId;

          }



          // Display live processing status

          if (event.status) {

            setStatus(event.status);

          }



          // ====================================
          // DISPLAY VERIFIED TEXT GRADUALLY
          // ====================================

          if (event.text) {

            setStatus('');

            reply += event.text;

            update(reply);



            if (

              !window.matchMedia(

                '(prefers-reduced-motion: reduce)'

              ).matches

            ) {

              await new Promise(resolve =>

                setTimeout(resolve, 18)

              );

            }

          }



          // ====================================
          // COMPLETED RESPONSE
          // ====================================

          if (event.done) {

            complete = true;


            update(

              reply,

              event.sources

            );



            // Save conversation session for 30 days

            if (remember) {

              localStorage.setItem(

                key,

                JSON.stringify({

                  id: session.current,

                  expires:

                    Date.now() +

                    30 * 86400000

                })

              );

            }

          }

        }

      }



      // Check whether the stream completed

      if (!complete) {

        throw Error();

      }


    } catch {

      update(
        'Chat interrupted. Please retry.'
      );

    } finally {

      setBusy(false);

      setStatus('');

    }

  }



  // ====================================
  // CHAT INTERFACE
  // ====================================

  return (

    <div
      className="
        fixed bottom-4 right-4 z-[60]
        flex flex-col items-end gap-3
        text-sm text-white
      "
    >

      {open && (

        <section

          aria-label="Ask about Mohit"

          role="dialog"

          className="
            flex
            h-[min(620px,78dvh)]
            w-[min(410px,92vw)]
            flex-col
            overflow-hidden
            rounded-2xl
            border border-slate-700
            bg-slate-950
            shadow-2xl
          "

        >


          {/* HEADER */}

          <header
            className="
              flex items-center gap-3
              bg-blue-700 p-4
            "
          >

            <strong className="flex-1">

              Ask about Mohit

            </strong>



            {/* RESET CHAT BUTTON */}

            <button

              aria-label="Forget topics"

              title="Reset chat and forget saved topics"

              disabled={busy}

              onClick={reset}

            >

              <RotateCcw size={17} />

            </button>



            {/* CLOSE CHAT BUTTON */}

            <button

              aria-label="Close chat"

              onClick={() => setOpen(false)}

            >

              <X />

            </button>

          </header>



          {/* MODE SELECTOR */}

          <div className="flex gap-2 p-3">

            {[

              'Portfolio Q&A',

              'Job match'

            ].map((name, index) => (

              <button

                key={name}

                disabled={busy}

                className={

                  'flex-1 rounded-lg p-2 ' +

                  (

                    job === Boolean(index)

                      ? 'bg-blue-600'

                      : 'bg-slate-800'

                  )

                }

                onClick={() => {

                  if (job !== Boolean(index)) {

                    setJob(Boolean(index));

                    setInput('');

                  }

                }}

              >

                {name}

              </button>

            ))}

          </div>



          {/* MESSAGE HISTORY */}

          <div

            ref={log}

            role="log"

            className="
              min-h-0 flex-1
              space-y-3
              overflow-auto p-4
            "

          >


            {/* INITIAL MESSAGE */}

            {!messages.length && (

              <p>

                {job

                  ? 'Paste requirements without confidential information.'

                  : 'Ask about Mohit’s experience or projects.'

                }

              </p>

            )}



            {/* SUGGESTED QUESTIONS */}

            {!messages.length &&

              !job &&

              [

                'Give me a recruiter summary',

                'Does Mohit know Docker?',

                'Tell me about Instants'

              ].map(question => (

                <button

                  key={question}

                  className="
                    block rounded-lg
                    border border-slate-600
                    p-2
                    hover:bg-slate-800
                  "

                  onClick={() => send(question)}

                >

                  {question}

                </button>

              ))

            }



            {/* DISPLAY CHAT MESSAGES */}

            {messages.map((message, index) =>

              message.text && (

                <div key={index}>

                  <p

                    className={

                      'w-fit whitespace-pre-wrap break-words rounded-xl p-3 ' +

                      (

                        message.user

                          ? 'ml-auto bg-blue-600'

                          : 'bg-slate-800'

                      )

                    }

                  >

                    {message.text}

                  </p>



                  {/* SOURCE LINKS */}

                  {message.links?.map(link => (

                    <a

                      key={link.href}

                      href={link.href}

                      className="
                        text-sky-300 underline
                      "

                      onClick={() =>

                        setOpen(false)

                      }

                    >

                      {link.label}

                    </a>

                  ))}

                </div>

              )

            )}



            {/* LIVE PROCESSING STATUS */}

            {status && (

              <small role="status">

                {status}

              </small>

            )}

          </div>



          {/* INPUT SECTION */}

          <form

            className="
              border-t border-slate-700
              p-3
            "

            onSubmit={event => {

              event.preventDefault();

              send(input);

            }}

          >


            {/* CONVERSATION MEMORY */}

            <label className="text-xs">

              <input

                type="checkbox"

                disabled={busy}

                checked={remember}

                onChange={event =>

                  event.target.checked

                    ? setRemember(true)

                    : reset()

                }

              />

              {' '}Remember topics for 30 days

            </label>



            {/* MESSAGE INPUT */}

            <div className="my-2 flex items-center gap-2">

              <textarea

                className="
                  min-w-0 flex-1
                  rounded-lg
                  bg-slate-800
                  p-3
                "

                rows={job ? 4 : 2}

                maxLength={job ? 6000 : 700}

                value={input}

                onChange={event =>

                  setInput(event.target.value)

                }

                placeholder={

                  job

                    ? 'Paste job requirements…'

                    : 'Ask about Mohit…'

                }

                onKeyDown={event => {

                  if (

                    !job &&

                    event.key === 'Enter' &&

                    !event.shiftKey &&

                    !event.nativeEvent.isComposing

                  ) {

                    event.preventDefault();

                    send(input);

                  }

                }}

              />



              {/* SEND BUTTON */}

              <button

                aria-label="Send"

                disabled={

                  busy || !input.trim()

                }

                className="
                  rounded-lg
                  bg-blue-600
                  p-3
                  disabled:opacity-40
                "

              >

                <Send size={18} />

              </button>

            </div>



            {/* PRIVACY NOTICE */}

            <small>

              {job

                ? 'Technology mentions only · no hiring score'

                : 'Avoid sharing private details.'

              }

            </small>

          </form>

        </section>

      )}



      {/* FLOATING CHAT BUTTON */}

      <button

        className="
          flex items-center gap-2
          rounded-full
          bg-blue-600
          px-5 py-4
          shadow-lg
        "

        onClick={() => setOpen(!open)}

      >

        <MessageCircle size={20} />

        {open ? 'Close' : 'Ask Mohit’s AI'}

      </button>

    </div>

  );

}