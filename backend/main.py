import configparser
import os
import arxiv
import google.generativeai as genai
from datetime import datetime
import re

def load_config():
    config = configparser.ConfigParser()
    config_path = os.path.join(os.path.dirname(__file__), '..', 'config', 'config.ini')
    config.read(config_path)
    return config

def get_gemini_model(api_key):
    genai.configure(api_key=api_key)
    return genai.GenerativeModel('gemini-pro')

def search_arxiv(query, max_results):
    client = arxiv.Client()
    search = arxiv.Search(
        query=query,
        max_results=max_results,
        sort_by=arxiv.SortCriterion.SubmittedDate,
        sort_order=arxiv.SortOrder.Descending
    )
    return client.results(search)

def generate_article_content(model, abstract):
    prompt = f"Summarize the following academic paper abstract into a concise, engaging, and easy-to-understand article suitable for a general audience. Highlight the key findings and their implications. Abstract:{abstract}"
    try:
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        print(f"Error generating content with Gemini: {e}")
        return "Could not generate summary."

def slugify(text):
    text = text.lower()
    text = re.sub(r'[^\w\s-]', '', text)
    text = re.sub(r'[\s_-]+', '-', text)
    text = text.strip('-')
    return text

def main():
    config = load_config()

    # Gemini API setup
    gemini_api_key = os.getenv("GEMINI_API_KEY", config['GEMINI']['api_key'])
    if not gemini_api_key or gemini_api_key == "your_gemini_api_key":
        print("GEMINI_API_KEY not found. Please set it in config.ini or as an environment variable.")
        return
    gemini_model = get_gemini_model(gemini_api_key)

    # arXiv search
    arxiv_query = config['ARXIV']['query']
    arxiv_max_results = int(config['ARXIV']['max_results'])
    print(f"Searching arXiv for '{arxiv_query}' with {arxiv_max_results} results...")
    papers = search_arxiv(arxiv_query, arxiv_max_results)

    # Output directory for Next.js articles
    output_dir = os.path.join(os.path.dirname(__file__), '..', config['STATIC_SITE']['output_dir'])
    os.makedirs(output_dir, exist_ok=True)

    for paper in papers:
        print(f"Processing paper: {paper.title}")
        summary_content = generate_article_content(gemini_model, paper.summary)

        # Generate Markdown file
        slug = slugify(paper.title)
        file_name = f"{slug}.md"
        file_path = os.path.join(output_dir, file_name)

        # Front matter for Next.js (or any static site generator)
        front_matter = f"""
--- 
title: "{paper.title.replace('"', '\"')}"
date: "{datetime.now().isoformat()}"
authors: "{', '.join([author.name for author in paper.authors])}"
arxiv_url: "{paper.entry_id}"
---

{summary_content}

[Read the full paper on arXiv]({paper.entry_id})
"""
        with open(file_path, 'w', encoding='utf8') as f:
            f.write(front_matter)
        print(f"Generated article: {file_path}")

if __name__ == "__main__":
    main()