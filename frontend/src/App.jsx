import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm"; // turns bare URLs (e.g. "Apply Link: https://...") into clickable links

const PLACEHOLDER_RESULTS = "_Results will appear here after search..._";
const PLACEHOLDER_SOURCES = "_Source links will appear here..._";

// Open every link in a new tab.
const mdComponents = {
  a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
};

function Markdown({ children }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
      {children}
    </ReactMarkdown>
  );
}

export default function App() {
  // Keys live only in React state — never persisted.
  const [groqKey, setGroqKey] = useState("");
  const [tavilyKey, setTavilyKey] = useState("");
  const [role, setRole] = useState("AI / ML / Generative AI Engineer");
  const [experience, setExperience] = useState("3 to 5");
  const [location, setLocation] = useState("Bengaluru, India");
  const [skills, setSkills] = useState("RAG, LLM, LangChain, LangGraph");

  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState(PLACEHOLDER_RESULTS);
  const [sources, setSources] = useState(PLACEHOLDER_SOURCES);

  async function handleSearch(e) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setAnswer("_Searching the web and extracting jobs — this can take a little while..._");
    setSources("");
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groq_api_key: groqKey,
          tavily_api_key: tavilyKey,
          role_type: role,
          experience,
          location,
          skills,
        }),
      });
      if (!res.ok) throw new Error(`Server responded with ${res.status}`);
      const data = await res.json();
      setAnswer(data.answer || "_No matching jobs found._");
      setSources(data.sources || "_No sources returned._");
    } catch (err) {
      setAnswer(`❌ Could not reach the server.\n\n\`\`\`\n${err.message}\n\`\`\``);
      setSources("");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <header id="header">
        <h1>⚙ AI Job Search Agent</h1>
        <p>
          Powered by LangGraph · Groq · Tavily — finds real AI/ML job listings across LinkedIn,
          Naukri &amp; Indeed
        </p>
      </header>

      <form onSubmit={handleSearch}>
        <section id="keys-panel">
          <div className="section-title">🔑 Your API Keys</div>
          <div className="key-note">
            Your keys are used only for your search and are never stored or logged.
          </div>
          <div className="row">
            <label>
              <span>Groq API Key</span>
              <input
                type="password"
                placeholder="gsk_..."
                value={groqKey}
                onChange={(e) => setGroqKey(e.target.value)}
                autoComplete="off"
              />
            </label>
            <label>
              <span>Tavily API Key</span>
              <input
                type="password"
                placeholder="tvly-..."
                value={tavilyKey}
                onChange={(e) => setTavilyKey(e.target.value)}
                autoComplete="off"
              />
            </label>
          </div>
          <div className="key-note">
            Get your free keys →{" "}
            <a href="https://console.groq.com" target="_blank" rel="noopener noreferrer">
              Groq Console
            </a>{" "}
            &nbsp;|&nbsp;{" "}
            <a href="https://app.tavily.com" target="_blank" rel="noopener noreferrer">
              Tavily Dashboard
            </a>
          </div>
        </section>

        <div className="main-row">
          <section id="input-panel">
            <div className="section-title">Search Criteria</div>
            <label>
              <span>Role Type</span>
              <input
                type="text"
                placeholder="e.g. Generative AI Engineer"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            </label>
            <label>
              <span>Experience (years)</span>
              <input
                type="text"
                placeholder="e.g. 3 to 5"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
              />
            </label>
            <label>
              <span>Location</span>
              <input
                type="text"
                placeholder="e.g. Bengaluru, India"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </label>
            <label>
              <span>Skills (comma-separated)</span>
              <textarea
                rows={2}
                placeholder="e.g. RAG, LLM, LangChain, LangGraph"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
              />
            </label>
            <button id="search-btn" type="submit" disabled={loading}>
              {loading ? "Searching…" : "🔍  Search Jobs"}
            </button>
          </section>

          <section id="output-panel">
            <div className="section-title">Job Results</div>
            <div id="results-box" className={loading ? "loading" : ""}>
              <Markdown>{answer}</Markdown>
            </div>
            <div className="section-title" style={{ marginTop: 20 }}>
              Sources
            </div>
            <div id="sources-box">
              <Markdown>{sources || " "}</Markdown>
            </div>
          </section>
        </div>
      </form>

      <footer id="footer">
        Results are fetched live from the web. Always verify job details on the source platform.
      </footer>
    </div>
  );
}
