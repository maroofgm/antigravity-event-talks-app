import os
import requests
import feedparser
from flask import Flask, jsonify, render_template

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache to speed up requests and handle intermittent network issues
cache = {
    "data": None,
    "last_fetched": None
}

def fetch_and_parse_feed():
    try:
        # Fetch the XML feed with a browser-like User-Agent
        headers = {
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        response = requests.get(FEED_URL, headers=headers, timeout=10)
        response.raise_for_status()
        
        # Parse the XML feed content
        feed = feedparser.parse(response.content)
        
        parsed_entries = []
        for entry in feed.entries:
            # Safely extract the content/body of the release note
            content_body = ""
            if "content" in entry and len(entry.content) > 0:
                content_body = entry.content[0].value
            elif "summary" in entry:
                content_body = entry.summary
            
            # Format and parse details
            parsed_entries.append({
                "id": entry.get("id", entry.get("link", "")),
                "title": entry.get("title", "No Title"),
                "link": entry.get("link", FEED_URL),
                "published": entry.get("published", entry.get("updated", "")),
                "content": content_body,
            })
            
        return parsed_entries, None
    except Exception as e:
        return None, str(e)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/release-notes")
def release_notes():
    entries, error = fetch_and_parse_feed()
    if error:
        return jsonify({
            "success": False,
            "error": error
        }), 500
    
    return jsonify({
        "success": True,
        "entries": entries
    })

if __name__ == "__main__":
    # Flask runner config
    port = int(os.environ.get("PORT", 5001))
    app.run(host="0.0.0.0", port=port, debug=True)
