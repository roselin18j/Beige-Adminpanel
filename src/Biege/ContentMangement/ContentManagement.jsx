import React, { useState } from "react";
import { FaThLarge, FaImage, FaNewspaper, FaFileAlt, FaImages } from "react-icons/fa";
import LandingPageBuilder from "./LandingPageBuilder";
import Banners from "./Banners";
import BlogManagement from "./BlogManagement";
import StaticPages from "./StaticPages";
import MediaLibrary from "./MediaLibrary";

const tabs = [
    { key: "landing", label: "Landing Page Builder", icon: FaThLarge },
    { key: "banners", label: "Banners", icon: FaImage },
    { key: "blogs", label: "Blog", icon: FaNewspaper },
    { key: "pages", label: "Static Pages", icon: FaFileAlt },
    { key: "media", label: "Media Library", icon: FaImages },
];

const ContentManagement = () => {
    const [activeTab, setActiveTab] = useState("landing");

    const renderContent = () => {
        switch (activeTab) {
            case "landing": return <LandingPageBuilder />;
            case "banners": return <Banners />;
            case "blogs": return <BlogManagement />;
            case "pages": return <StaticPages />;
            case "media": return <MediaLibrary />;
            default: return <LandingPageBuilder />;
        }
    };

    return (
        <div className="min-h-screen bg-[#f5f6fb] px-3.5 py-[18px] text-[#1f2a4a] md:px-8 md:py-7">
            <div className="mb-6"><h1 className="mb-1 text-[28px] font-bold text-black">Content Management</h1><p className="text-sm text-black">Manage Beige homepage, banners, blogs, website pages and media.</p></div>
            <div className="mb-5 flex gap-2 overflow-x-auto rounded-2xl border border-[#e9ebf3] bg-white p-2 shadow-[0_4px_18px_rgba(31,42,74,0.04)]">
                {tabs.map(({ key, label, icon: Icon }) => <button key={key} type="button" onClick={() => setActiveTab(key)} className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[10px] px-[16px] py-[10px] text-[13px] font-semibold transition ${activeTab === key ? "bg-[#6f533b] text-white shadow-[0_6px_14px_rgba(111,83,59,0.2)]" : "text-[#5a432f] hover:bg-[#fff9ef]"}`}><Icon />{label}</button>)}
            </div>
            {renderContent()}
        </div>
    );
};

export default ContentManagement;
