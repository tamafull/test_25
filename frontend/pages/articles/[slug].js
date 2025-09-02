import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { remark } from 'remark';
import html from 'remark-html';

const articlesDirectory = path.join(process.cwd(), 'articles');

export async function getStaticPaths() {
  const fileNames = fs.readdirSync(articlesDirectory);
  const paths = fileNames.map((fileName) => ({
    params: {
      slug: fileName.replace(/\.md$/, ''),
    },
  }));
  return {
    paths,
    fallback: false,
  };
}

export async function getStaticProps({ params }) {
  const fullPath = path.join(articlesDirectory, `${params.slug}.md`);
  const fileContents = fs.readFileSync(fullPath, 'utf8');

  const { data, content } = matter(fileContents);

  const processedContent = await remark().use(html).process(content);
  const contentHtml = processedContent.toString();

  return {
    props: {
      articleData: {
        slug: params.slug,
        contentHtml,
        ...data,
      },
    },
  };
}

export default function Article({ articleData }) {
  return (
    <div>
      <h1>{articleData.title}</h1>
      <p>By {articleData.authors} on {new Date(articleData.date).toLocaleDateString()}</p>
      <div dangerouslySetInnerHTML={{ __html: articleData.contentHtml }} />
      {articleData.arxiv_url && (
        <p>
          <a href={articleData.arxiv_url} target="_blank" rel="noopener noreferrer">
            Read the full paper on arXiv
          </a>
        </p>
      )}
    </div>
  );
}
