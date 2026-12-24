import { CHANNELS } from "../content/channels";
import ChannelIcon from "../ui/ChannelIcon";
import { Container } from "../ui/Section";

/** Limits come from content/channels.ts, which a test compares with the backend adapters. */
export default function RulesTable() {
    return (
        <section className="on-pop bg-night py-16 text-paper md:py-24">
            <Container>
                <h2 className="max-w-2xl font-sans text-3xl font-semibold tracking-tight text-balance md:text-5xl md:leading-[1.08]">
                    Every network has its own rules. <span className="text-pop-sun">We remember them.</span>
                </h2>
                <p className="mt-4 max-w-xl text-lg text-paper/75">Social AI checks these before you schedule, while there's still time to fix things.</p>
                <table className="mt-10 block w-full text-left md:table">
                    <thead className="hidden md:table-header-group">
                        <tr className="border-b border-paper/25">
                            {["Network", "Characters", "Images or videos", "Formats"].map((heading) => (
                                <th key={heading} scope="col" className="py-3 pr-4 font-medium text-paper/75">{heading}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="block md:table-row-group">
                        {CHANNELS.map((channel) => (
                            <tr key={channel.slug} className="grid grid-cols-2 gap-x-4 gap-y-1 border-b border-paper/15 py-5 md:table-row">
                                <th scope="row" className="col-span-2 mb-2 md:py-4 md:pr-4">
                                    <span className="flex items-center gap-3 font-sans text-xl font-semibold">
                                        <ChannelIcon slug={channel.slug} className="size-10" />{channel.name}
                                    </span>
                                </th>
                                <td className="font-sans text-2xl font-semibold text-pop-sun md:py-4 md:text-3xl">
                                    {channel.limits.characters.toLocaleString("en-US")}
                                    <span className="ml-1.5 font-body text-sm font-normal text-paper/75 md:hidden">characters</span>
                                </td>
                                <td className="font-sans text-2xl font-semibold text-pop-mint md:py-4 md:text-3xl">
                                    {channel.limits.media === 1 ? "1" : `Up to ${channel.limits.media}`}
                                    <span className="ml-1.5 font-body text-sm font-normal text-paper/75 md:hidden">{channel.slug === "youtube" ? "video" : "files"}</span>
                                </td>
                                <td className="col-span-2 text-paper/75 md:py-4 md:text-paper">{channel.formats}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Container>
        </section>
    );
}
