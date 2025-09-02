import Head from 'next/head';
import Link from 'next/link';
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

export async function getStaticProps() {
  const articlesDirectory = path.join(process.cwd(), 'articles');
  const fileNames = fs.readdirSync(articlesDirectory);

  const allArticlesData = fileNames.map((fileName) => {
    const slug = fileName.replace(/\.md$/, '');
    const fullPath = path.join(articlesDirectory, fileName);
    const fileContents = fs.readFileSync(fullPath, 'utf8');
    const { data } = matter(fileContents);

    return {
      slug,
      ...data,
    };
  });

  // Sort articles by date in descending order
  allArticlesData.sort((a, b) => {
    const dateA = new Date(a.date);
    const dateB = new Date(b.date);
    return dateB.getTime() - dateA.getTime();
  });

  return {
    props: {
      allArticlesData,
    },
  };
}

export default function Home({ allArticlesData }) {
  return (
    <>
      <Head>
        <title>Latest Research Articles</title>
        <meta name="description" content="Automatically generated articles on the latest research papers." />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <main>
        <h1>Latest Research Articles</h1>
        <ul>
          {allArticlesData.map(({ slug, title, date, authors }) => (
            <li key={slug}>
              <Link href={`/articles/${slug}`}>
                <a>
                  <h2>{title}</h2>
                  <p>By {authors} on {new Date(date).toLocaleDateString()}</p>
                </a>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}