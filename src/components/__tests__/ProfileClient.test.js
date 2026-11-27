import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { signOut } from "next-auth/react";
import ProfileClient from "../ProfileClient";

jest.mock("next/image", () => (props) => <img src={props.src} alt={props.alt} width={props.width} height={props.height}/>);
const mockRouter = { refresh: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => mockRouter }));
jest.mock("next-auth/react", () => ({ signOut: jest.fn() }));
jest.mock("next/link", () => ({ children, ...props }) => <a {...props}>{children}</a>);
const mockToggleTheme = jest.fn();
let mockTheme = "dark";
jest.mock("@/components/ThemeProvider", () => ({ useTheme: () => ({ theme: mockTheme, toggleTheme: mockToggleTheme }) }));
jest.mock("@/components/Footer", () => () => <footer>Footer</footer>);

const account = { id: "user-1234", name: "Taylor Tester", email: "taylor@example.com", created_at: "2024-03-01T12:00:00Z", image: null };
const originalFetch = global.fetch;
describe("ProfileClient", () => {
  beforeEach(() => { jest.clearAllMocks(); mockTheme = "dark"; global.fetch = jest.fn(); });
  afterEach(() => { global.fetch = originalFetch; });

  test("renders labelled account fields without exposing internal identifiers", () => {
    render(<ProfileClient user={account}/>);
    expect(screen.getByRole("textbox", { name: "Your name" })).toHaveValue(account.name);
    expect(screen.getByRole("textbox", { name: "Email address" })).toHaveValue(account.email);
    expect(screen.queryByText(account.id)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Save your details/ })).toBeEnabled();
  });
  test("keeps the Google account email read-only", async () => {
    const interaction = userEvent.setup(); render(<ProfileClient user={account}/>);
    const email = screen.getByRole("textbox", { name: "Email address" });
    expect(email).toHaveAttribute("readonly");
    await interaction.type(email, "changed@example.com");
    expect(email).toHaveValue(account.email);
  });
  test("shows the member month and year", () => {
    render(<ProfileClient user={account}/>);
    expect(screen.getByText(/since March 2024/)).toBeInTheDocument();
  });
  test("does not invent a member date when none is available", () => {
    render(<ProfileClient user={{ ...account, created_at: null }}/>);
    expect(screen.queryByText(/Part of your launch routine since/)).not.toBeInTheDocument();
  });
  test("uses a decorative account avatar when provided", () => {
    const { container } = render(<ProfileClient user={{ ...account, image: "https://example.com/avatar.jpg" }}/>);
    const image = container.querySelector("img");
    expect(image).toHaveAttribute("src", "https://example.com/avatar.jpg");
    expect(image).toHaveAttribute("alt", "");
  });
  test("provides an initial fallback without requesting an avatar", () => {
    const { container } = render(<ProfileClient user={account}/>);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("T")).toBeInTheDocument();
  });
  test("rejects a whitespace-only name before making a request", async () => {
    const interaction = userEvent.setup(); render(<ProfileClient user={account}/>);
    await interaction.clear(screen.getByRole("textbox", { name: "Your name" }));
    await interaction.type(screen.getByRole("textbox", { name: "Your name" }), "   ");
    await interaction.click(screen.getByRole("button", { name: /Save your details/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a name before saving.");
    expect(global.fetch).not.toHaveBeenCalled();
  });
  test("saves a trimmed name using the existing API and announces success", async () => {
    const interaction = userEvent.setup(); global.fetch.mockResolvedValue({ ok: true });
    render(<ProfileClient user={account}/>);
    await interaction.clear(screen.getByRole("textbox", { name: "Your name" }));
    await interaction.type(screen.getByRole("textbox", { name: "Your name" }), "  Taylor Updated  ");
    await interaction.click(screen.getByRole("button", { name: /Save your details/ }));
    expect(global.fetch).toHaveBeenCalledWith("/api/user/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Taylor Updated" }) });
    expect(await screen.findByRole("status")).toHaveTextContent("Your profile has been updated.");
    expect(mockRouter.refresh).toHaveBeenCalledTimes(1);
  });
  test("retains edits after a server failure and permits retry", async () => {
    const interaction = userEvent.setup(); global.fetch.mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce({ ok: true });
    render(<ProfileClient user={account}/>);
    const name = screen.getByRole("textbox", { name: "Your name" });
    await interaction.clear(name); await interaction.type(name, "Updated name");
    await interaction.click(screen.getByRole("button", { name: /Save your details/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be saved");
    expect(name).toHaveValue("Updated name"); expect(mockRouter.refresh).not.toHaveBeenCalled();
    await interaction.click(screen.getByRole("button", { name: /Save your details/ }));
    expect(await screen.findByRole("status")).toHaveTextContent("has been updated");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
  test("announces a network failure without refreshing saved account data", async () => {
    const interaction = userEvent.setup(); global.fetch.mockRejectedValue(new Error("offline"));
    render(<ProfileClient user={account}/>);
    await interaction.click(screen.getByRole("button", { name: /Save your details/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("previous details are unchanged");
    expect(mockRouter.refresh).not.toHaveBeenCalled();
  });
  test("prevents duplicate submissions while a save is pending", async () => {
    const interaction = userEvent.setup(); let finish;
    global.fetch.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    render(<ProfileClient user={account}/>);
    await interaction.click(screen.getByRole("button", { name: /Save your details/ }));
    expect(screen.getByRole("button", { name: /Saving/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Reset changes" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Your name" })).toBeDisabled();
    await act(async () => { finish({ ok: true }); });
    await waitFor(() => expect(screen.getByRole("button", { name: /Save your details/ })).toBeEnabled());
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
  test("reset returns unsaved changes to the account name without a request", async () => {
    const interaction = userEvent.setup(); render(<ProfileClient user={account}/>);
    const name = screen.getByRole("textbox", { name: "Your name" });
    await interaction.clear(name); await interaction.type(name, "Unsaved name");
    await interaction.click(screen.getByRole("button", { name: "Reset changes" }));
    expect(name).toHaveValue(account.name); expect(global.fetch).not.toHaveBeenCalled();
  });
  test.each([["dark", "After hours", "Switch to light"], ["light", "Daylight", "Switch to dark"]])("shows %s theme state and switches through the theme provider", async (theme,label,button) => {
    mockTheme = theme; const interaction = userEvent.setup(); render(<ProfileClient user={account}/>);
    expect(screen.getByText(label)).toBeInTheDocument();
    await interaction.click(screen.getByRole("button", { name: `${button} ↗` }));
    expect(mockToggleTheme).toHaveBeenCalledTimes(1); expect(global.fetch).not.toHaveBeenCalled();
  });
  test("sign-out returns to the public website", async () => {
    const interaction = userEvent.setup(); render(<ProfileClient user={account}/>);
    await interaction.click(screen.getByRole("button", { name: "Sign out ↗" }));
    expect(signOut).toHaveBeenCalledWith({ callbackUrl: "/" });
  });
});
