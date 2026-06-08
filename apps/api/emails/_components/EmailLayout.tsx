import type { ReactNode } from "react";
import {
	Body,
	Column,
	Container,
	Head,
	Html,
	Img,
	Link,
	Preview,
	Row,
	Section,
	Tailwind,
	Text,
} from "react-email";
import { SSFonts } from "../font";
import { tailwindConfig } from "../theme";

const LOGO_SRC =
	"https://res.cloudinary.com/dsegfgrpm/image/upload/v1777306322/logo_qudvrk.png";

type Props = { preview: string; children: ReactNode };

export function EmailLayout({ preview, children }: Props) {
	return (
		<Tailwind config={tailwindConfig}>
			<Html lang="en">
				<Head>
					<SSFonts />
				</Head>
				<Body
					style={{
						backgroundColor: "#f0f5f5",
						margin: 0,
						padding: 0,
						fontFamily: "Inter, Arial, sans-serif",
					}}
				>
					<Preview>{preview}</Preview>
					<Container
						style={{
							maxWidth: "600px",
							margin: "0 auto",
							padding: "40px 16px 24px",
						}}
					>
						{/* Card */}
						<Section
							style={{
								backgroundColor: "#ffffff",
								borderRadius: "12px",
								border: "1px solid #e2e8e8",
								borderTop: "3px solid #059669",
								overflow: "hidden",
							}}
						>
							{/* Navbar */}
							<Section
								style={{
									padding: "18px 32px",
									borderBottom: "1px solid #f0f4f4",
								}}
							>
								<Row>
									<Column
										style={{ width: "26px", verticalAlign: "middle" }}
									>
										<Img
											src={LOGO_SRC}
											alt=""
											width={20}
											style={{ display: "block" }}
										/>
									</Column>
									<Column
										style={{ paddingLeft: "8px", verticalAlign: "middle" }}
									>
										<Text
											style={{
												margin: 0,
												fontSize: "14px",
												fontWeight: "600",
												color: "#0f1c1c",
												letterSpacing: "-0.2px",
											}}
										>
											Scholarship Hunt
										</Text>
									</Column>
								</Row>
							</Section>

							{/* Content */}
							<Section
								style={{
									padding: "48px 40px 44px",
									textAlign: "center",
								}}
							>
								{children}
							</Section>
						</Section>

						{/* Footer */}
						<Section style={{ padding: "20px 0", textAlign: "center" }}>
							<Text
								style={{
									margin: "0 0 6px",
									fontSize: "12px",
									color: "#6b7c7c",
									textAlign: "center",
									lineHeight: "1.6",
								}}
							>
								<Link
									href="https://x.com/shaadahmmed"
									style={{
										color: "#6b7c7c",
										textDecoration: "none",
										margin: "0 8px",
									}}
								>
									Twitter
								</Link>
								·
								<Link
									href="https://www.linkedin.com/in/shaadahmmed"
									style={{
										color: "#6b7c7c",
										textDecoration: "none",
										margin: "0 8px",
									}}
								>
									LinkedIn
								</Link>
								·
								<Link
									href="https://github.com/shaadahmmed"
									style={{
										color: "#6b7c7c",
										textDecoration: "none",
										margin: "0 8px",
									}}
								>
									GitHub
								</Link>
							</Text>
							<Text
								style={{
									margin: 0,
									fontSize: "11px",
									color: "#94a3a3",
									textAlign: "center",
									lineHeight: "1.6",
								}}
							>
								© 2025 Scholarship Hunt · 100 Feet, Madani Avenue · Dhaka,
								1212
							</Text>
						</Section>
					</Container>
				</Body>
			</Html>
		</Tailwind>
	);
}
