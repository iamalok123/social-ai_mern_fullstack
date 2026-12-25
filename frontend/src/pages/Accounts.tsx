import { useEffect, useState } from "react"
import AccountList from "../components/Account/AccountList"
import { toast } from "sonner"
import { api, API_PATHS } from "../api/axios"
import { RefreshCwIcon, Share2Icon } from "lucide-react"
import Button from "../components/ui/Button"
import Dialog from "../components/ui/Dialog"
import EmptyState from "../components/ui/EmptyState"
import { networkName } from "../components/ui/NetworkIcon"
import PageHeader, { PageBody } from "../components/ui/PageHeader"
import { useAppData } from "../context/AppDataContext"

import InstagramConnectModal from "../components/Account/InstagramConnectModal"

const Accounts = () => {
    // Shared with the sidebar, which shows the same channels
    const { accounts, accountsState, setAccounts } = useAppData()
    const [disconnecting, setDisconnecting] = useState<any | null>(null)
    const [removing, setRemoving] = useState(false)
    const [connecting, setConnecting] = useState<string | null>(null)
    const [isSyncing, setIsSyncing] = useState<boolean>(false)
    const [showInstagramModal, setShowInstagramModal] = useState<boolean>(false)

    const fetchAccounts = async (isSync = false, platform?: string | null, successMsg?: string, loginMethod?: string) => {
        try {
            if (isSync) {
                setIsSyncing(true);
                const label = platform ? platform.charAt(0).toUpperCase() + platform.slice(1) : "Social Media";
                toast.loading(`Syncing ${label} account...`, { id: "sync" });
                const syncUrl = loginMethod
                    ? `${API_PATHS.OAUTH.SYNC}?loginMethod=${encodeURIComponent(loginMethod)}`
                    : API_PATHS.OAUTH.SYNC;
                await api.get(syncUrl);
                toast.success(successMsg || "Accounts synced!", { id: "sync" });
            }

            const { data } = await api.get(API_PATHS.ACCOUNTS.GET_ALL);
            setAccounts(Array.isArray(data) ? data : []);
        } catch (error: any) {
            if (error?.response?.status !== 401) {
                toast.error(error.response?.data?.message || "Failed to fetch accounts");
            }
        } finally {
            setConnecting(null);
            setIsSyncing(false);
        }
    }

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const connectedPlatform = params.get("connected");
        const connectedUsername = params.get("username");
        const syncNeeded = params.get("sync") === "true";
        const errorMsg = params.get("error");
        const loginMethod = params.get("loginMethod");

        window.history.replaceState({}, document.title, window.location.pathname);

        if (connectedPlatform) {
            const label = connectedPlatform.charAt(0).toUpperCase() + connectedPlatform.slice(1);
            const handle = connectedUsername ? ` (@${connectedUsername})` : ""
            fetchAccounts(true, connectedPlatform, `${label}${handle} connected!`, loginMethod || undefined)
        } else if (errorMsg) {
            toast.error(`Connection failed: ${decodeURIComponent(errorMsg)}`)
            fetchAccounts();
        } else if (syncNeeded) {
            fetchAccounts(true, null, "Accounts synced!")
        } else {
            fetchAccounts()
        }
    }, [])

    const triggerConnect = async (platformId: string, loginMethod?: string) => {
        setConnecting(platformId);
        try {
            const { data } = await api.get(API_PATHS.OAUTH.GET_CONNECT_URL(platformId, loginMethod));
            window.location.href = data.url;
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error?.message || `Failed to connect ${platformId}`);
            setConnecting(null);
        }
    };

    const handleConnect = async (platformId: string) => {
        if (platformId === "instagram") {
            setShowInstagramModal(true);
            return;
        }
        await triggerConnect(platformId);
    };

    const handleInstagramModalSelect = async (loginMethod: "instagram_login" | "facebook_login") => {
        setShowInstagramModal(false);
        await triggerConnect("instagram", loginMethod);
    };

    const confirmDisconnect = async () => {
        setRemoving(true)
        try {
            await api.delete(API_PATHS.ACCOUNTS.DELETE(disconnecting._id))
            toast.success("Channel disconnected")
            setDisconnecting(null)
            await fetchAccounts()
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "The channel could not be disconnected")
        } finally {
            setRemoving(false)
        }
    }

    return (
        <>
            <PageHeader
                icon={Share2Icon}
                color="bg-pop-sky"
                title="Channels"
                actions={
                    <Button loading={isSyncing} disabled={connecting !== null} onClick={() => fetchAccounts(true, null, "Channels are up to date.")}>
                        {!isSyncing && <RefreshCwIcon className="size-4" aria-hidden="true" />}Refresh
                    </Button>
                }
            />
            <PageBody>
                <div className="mx-auto max-w-5xl">
                    {accountsState === "loading" ? (
                        <div className="h-52 animate-pulse rounded-2xl bg-ink/6" role="status" aria-label="Loading channels" />
                    ) : accountsState === "error" ? (
                        <EmptyState icon={Share2Icon} color="bg-pop-coral" title="Your channels didn't load" text="Check your connection and try again.">
                            <Button onClick={() => fetchAccounts()}>Try again</Button>
                        </EmptyState>
                    ) : <AccountList accounts={accounts} connecting={connecting} onConnect={handleConnect} onDisconnect={setDisconnecting} />}
                </div>
            </PageBody>

            {disconnecting && (
                <Dialog
                    title={`Disconnect ${networkName(disconnecting.platform)}?`}
                    width="max-w-md"
                    onClose={() => setDisconnecting(null)}
                    footer={
                        <>
                            <Button variant="ghost" onClick={() => setDisconnecting(null)}>Keep it</Button>
                            <Button variant="danger" loading={removing} onClick={confirmDisconnect}>Disconnect</Button>
                        </>
                    }
                >
                    <p className="p-5 text-[15px] text-muted">Posts that are scheduled for this channel will not go out. You can connect it again at any time.</p>
                </Dialog>
            )}

            <InstagramConnectModal
                isOpen={showInstagramModal}
                onClose={() => setShowInstagramModal(false)}
                onSelectOption={handleInstagramModalSelect}
                isConnecting={connecting === "instagram"}
            />
        </>
    )
}

export default Accounts
