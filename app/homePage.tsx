"use client";

import SideBar from "@/app/components/SideBar";
import FilteredPosts from "@/app/components/FilteredPosts";
import { PostData } from "@/lib/posts";

interface HomeProps {
  posts: PostData[];
  groupedPosts: { [year: string]: { [month: string]: PostData[] } };
}

const Home = ({ posts, groupedPosts }: HomeProps) => {
  return (
    <div className="flex h-screen">
      <SideBar groupedPosts={groupedPosts} />
      <FilteredPosts allPostsData={posts} />
    </div>
  );
};

export default Home;
