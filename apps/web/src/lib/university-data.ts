export interface ScholarshipOffer {
	name: string;
	description: string;
	amount: string;
}

export interface University {
	id: string;
	name: string;
	country: string;
	flag: string;
	city: string;
	rank: number;
	description: string;
	acceptanceRate: string;
	intlStudents: string;
	scholarships: ScholarshipOffer[];
	logoLetter: string;
	gradient: string;
}

export const universities: University[] = [
	{
		id: "harvard",
		name: "Harvard University",
		country: "USA",
		flag: "🇺🇸",
		city: "Cambridge, MA",
		rank: 1,
		description:
			"America's oldest institution of higher learning, known for its law, business, and medical schools. A world leader in research and academic excellence.",
		acceptanceRate: "4%",
		intlStudents: "22%",
		scholarships: [
			{
				name: "Harvard Kennedy School Fellowship",
				description: "Full tuition for public service leaders",
				amount: "Full tuition",
			},
			{
				name: "Harvard-MIT Science Grant",
				description: "For STEM research candidates",
				amount: "$80,000/yr",
			},
			{
				name: "Global Scholars Program",
				description: "Need-based aid for international students",
				amount: "Up to $70,000/yr",
			},
		],
		logoLetter: "H",
		gradient: "from-[#A41034] to-[#7A0C26]",
	},
	{
		id: "mit",
		name: "MIT",
		country: "USA",
		flag: "🇺🇸",
		city: "Cambridge, MA",
		rank: 2,
		description:
			"World-renowned for engineering, technology, and innovation. MIT leads in AI, robotics, and cutting-edge scientific research.",
		acceptanceRate: "4.1%",
		intlStudents: "34%",
		scholarships: [
			{
				name: "MIT Presidential Fellowship",
				description: "For outstanding graduate researchers",
				amount: "Full tuition + stipend",
			},
			{
				name: "Legatum Fellowship",
				description: "Supports entrepreneurial ventures",
				amount: "$100,000",
			},
			{
				name: "MIT International Science Fund",
				description: "Research grants for global students",
				amount: "$60,000/yr",
			},
		],
		logoLetter: "M",
		gradient: "from-[#8B0000] to-[#5C0000]",
	},
	{
		id: "stanford",
		name: "Stanford University",
		country: "USA",
		flag: "🇺🇸",
		city: "Stanford, CA",
		rank: 3,
		description:
			"Located in Silicon Valley, Stanford is a powerhouse in entrepreneurship, computer science, and interdisciplinary research.",
		acceptanceRate: "3.9%",
		intlStudents: "24%",
		scholarships: [
			{
				name: "Stanford Graduate Fellowship",
				description: "For PhD students in any field",
				amount: "Full tuition + $60,000",
			},
			{
				name: "Knight-Hennessy Scholars",
				description: "Leadership development for global students",
				amount: "Full funding",
			},
			{
				name: "Stanford International Grant",
				description: "Need-based aid for undergraduates",
				amount: "Up to $75,000/yr",
			},
		],
		logoLetter: "S",
		gradient: "from-[#8C1515] to-[#5C0E0E]",
	},
	{
		id: "oxford",
		name: "University of Oxford",
		country: "UK",
		flag: "🇬🇧",
		city: "Oxford, England",
		rank: 4,
		description:
			"The oldest university in the English-speaking world, renowned for its tutorial system, humanities, and medical sciences.",
		acceptanceRate: "17.5%",
		intlStudents: "42%",
		scholarships: [
			{
				name: "Rhodes Scholarship",
				description: "Fully-funded for exceptional international students",
				amount: "Full tuition + living",
			},
			{
				name: "Clarendon Fund",
				description: "Academic merit scholarships for graduates",
				amount: "Full tuition + stipend",
			},
			{
				name: "Oxford Reach Scholarship",
				description: "Supporting students from developing countries",
				amount: "£45,000/yr",
			},
		],
		logoLetter: "O",
		gradient: "from-[#002147] to-[#001529]",
	},
	{
		id: "cambridge",
		name: "University of Cambridge",
		country: "UK",
		flag: "🇬🇧",
		city: "Cambridge, England",
		rank: 5,
		description:
			"Famous for its rigorous academic standards, stunning colleges, and pioneering research in sciences and mathematics.",
		acceptanceRate: "21%",
		intlStudents: "38%",
		scholarships: [
			{
				name: "Cambridge Trust Scholarship",
				description: "Full funding for international graduates",
				amount: "Full tuition + stipend",
			},
			{
				name: "Gates Cambridge",
				description: "Bill Gates funded merit scholarship",
				amount: "Full cost of study",
			},
			{
				name: "Commonwealth Shared Scholarship",
				description: "For students from Commonwealth nations",
				amount: "Full tuition + travel",
			},
		],
		logoLetter: "C",
		gradient: "from-[#A3153A] to-[#730E28]",
	},
	{
		id: "eth",
		name: "ETH Zürich",
		country: "Switzerland",
		flag: "🇨🇭",
		city: "Zürich",
		rank: 7,
		description:
			"Europe's leading science and technology university, known for engineering, computer science, and Nobel laureate alumni including Einstein.",
		acceptanceRate: "27%",
		intlStudents: "40%",
		scholarships: [
			{
				name: "ETH Excellence Scholarship",
				description: "Merit-based for outstanding master's students",
				amount: "CHF 40,000/yr",
			},
			{
				name: "ESOP Program",
				description: "Excellence scholarship for engineering students",
				amount: "Full tuition + CHF 12,000",
			},
			{
				name: "Swiss Government Excellence",
				description: "Research scholarships for PhD students",
				amount: "CHF 48,000/yr",
			},
		],
		logoLetter: "E",
		gradient: "from-[#00693E] to-[#004526]",
	},
	{
		id: "nus",
		name: "National University of Singapore",
		country: "Singapore",
		flag: "🇸🇬",
		city: "Singapore",
		rank: 8,
		description:
			"Asia's top university, excelling in engineering, computer science, and business. A vibrant research hub in the heart of Southeast Asia.",
		acceptanceRate: "30%",
		intlStudents: "35%",
		scholarships: [
			{
				name: "NUS President Scholarship",
				description: "Most prestigious NUS award for undergraduates",
				amount: "Full tuition + S$6,000",
			},
			{
				name: "NUS Research Scholarship",
				description: "For graduate research students",
				amount: "Full tuition + S$3,200/mo",
			},
			{
				name: "ASEAN Undergraduate Scholarship",
				description: "For ASEAN member country students",
				amount: "Full tuition + allowance",
			},
		],
		logoLetter: "N",
		gradient: "from-[#F47322] to-[#D45A0A]",
	},
	{
		id: "imperial",
		name: "Imperial College London",
		country: "UK",
		flag: "🇬🇧",
		city: "London, England",
		rank: 9,
		description:
			"Focused on science, engineering, medicine and business. Known for breakthrough research and strong industry connections.",
		acceptanceRate: "14%",
		intlStudents: "47%",
		scholarships: [
			{
				name: "Imperial President's Scholarship",
				description: "For top PhD candidates globally",
				amount: "Full tuition + £25,000",
			},
			{
				name: "Imperial Excellence Award",
				description: "Merit-based for undergraduate STEM students",
				amount: "£10,000/yr",
			},
			{
				name: "Chevening-Imperial Partnership",
				description: "Joint scholarship for future leaders",
				amount: "Full tuition + living",
			},
		],
		logoLetter: "I",
		gradient: "from-[#003E74] to-[#002244]",
	},
	{
		id: "ucla",
		name: "UCLA",
		country: "USA",
		flag: "🇺🇸",
		city: "Los Angeles, CA",
		rank: 11,
		description:
			"Leading public university known for its film school, engineering, and medical research. Located in sunny Southern California.",
		acceptanceRate: "10.8%",
		intlStudents: "15%",
		scholarships: [
			{
				name: "Regents Scholarship",
				description: "Highest merit scholarship at UCLA",
				amount: "Full tuition + $5,000",
			},
			{
				name: "UCLA International Education Fund",
				description: "Need-based for international students",
				amount: "Up to $40,000/yr",
			},
			{
				name: "Graduate Dean's Scholar",
				description: "For outstanding graduate applicants",
				amount: "Full tuition + stipend",
			},
		],
		logoLetter: "U",
		gradient: "from-[#2774AE] to-[#1A5380]",
	},
	{
		id: "toronto",
		name: "University of Toronto",
		country: "Canada",
		flag: "🇨🇦",
		city: "Toronto, ON",
		rank: 12,
		description:
			"Canada's top university, famous for AI research, the discovery of insulin, and its multicultural campus in downtown Toronto.",
		acceptanceRate: "43%",
		intlStudents: "28%",
		scholarships: [
			{
				name: "Lester B. Pearson Scholarship",
				description: "For exceptional international students",
				amount: "Full tuition + living",
			},
			{
				name: "U of T International Scholar Award",
				description: "Merit-based for undergraduates",
				amount: "CAD $50,000",
			},
			{
				name: "Ontario Graduate Scholarship",
				description: "Provincial support for graduate research",
				amount: "CAD $15,000/yr",
			},
		],
		logoLetter: "T",
		gradient: "from-[#00204E] to-[#001233]",
	},
	{
		id: "tsinghua",
		name: "Tsinghua University",
		country: "China",
		flag: "🇨🇳",
		city: "Beijing",
		rank: 13,
		description:
			"China's most prestigious university, excelling in engineering, computer science, and business. A cradle of China's tech leaders.",
		acceptanceRate: "5%",
		intlStudents: "12%",
		scholarships: [
			{
				name: "Chinese Government Scholarship",
				description: "Full scholarship for international students",
				amount: "Full tuition + CNY 3,000/mo",
			},
			{
				name: "Tsinghua University Scholarship",
				description: "Merit-based for graduate programs",
				amount: "Full tuition + CNY 5,000/mo",
			},
			{
				name: "Beijing International Student Fund",
				description: "Support for outstanding global talents",
				amount: "CNY 40,000/yr",
			},
		],
		logoLetter: "清",
		gradient: "from-[#8B1A1A] to-[#5C1010]",
	},
	{
		id: "anu",
		name: "Australian National University",
		country: "Australia",
		flag: "🇦🇺",
		city: "Canberra, ACT",
		rank: 15,
		description:
			"Australia's leading research university, known for astronomy, climate science, and public policy. Located in the capital city.",
		acceptanceRate: "35%",
		intlStudents: "44%",
		scholarships: [
			{
				name: "ANU Chancellor's International",
				description: "Merit-based for international undergraduates",
				amount: "AUD $25,000/yr",
			},
			{
				name: "ANU Research School Scholarship",
				description: "For PhD candidates across all fields",
				amount: "Full tuition + AUD $35,000",
			},
			{
				name: "Australia Awards Scholarship",
				description: "Government funded for developing nations",
				amount: "Full cost of study",
			},
		],
		logoLetter: "A",
		gradient: "from-[#00204E] to-[#00163A]",
	},
	{
		id: "munich",
		name: "LMU Munich",
		country: "Germany",
		flag: "🇩🇪",
		city: "Munich, Bavaria",
		rank: 16,
		description:
			"One of Germany's oldest and most prestigious universities, with outstanding programs in humanities, law, and life sciences.",
		acceptanceRate: "20%",
		intlStudents: "17%",
		scholarships: [
			{
				name: "DAAD Scholarship",
				description: "German government funding for intl students",
				amount: "€934/mo + benefits",
			},
			{
				name: "LMU Research Fellowship",
				description: "For doctoral researchers worldwide",
				amount: "€45,000/yr",
			},
			{
				name: "Bavarian Government Grant",
				description: "Support for international graduate students",
				amount: "€12,000/yr",
			},
		],
		logoLetter: "L",
		gradient: "from-[#009640] to-[#006B2D]",
	},
	{
		id: "sorbonne",
		name: "Sorbonne University",
		country: "France",
		flag: "🇫🇷",
		city: "Paris",
		rank: 17,
		description:
			"Historic French university excelling in humanities, medicine, and sciences. A global center for philosophy, literature, and research.",
		acceptanceRate: "15%",
		intlStudents: "21%",
		scholarships: [
			{
				name: "Eiffel Excellence Scholarship",
				description: "French government for top international students",
				amount: "€1,181/mo",
			},
			{
				name: "Sorbonne International Grant",
				description: "Need-based support for degree programs",
				amount: "€10,000/yr",
			},
			{
				name: "Erasmus Mundus Joint Program",
				description: "Joint European master's scholarships",
				amount: "Full tuition + €1,400/mo",
			},
		],
		logoLetter: "S",
		gradient: "from-[#002B5C] to-[#001A38]",
	},
	{
		id: "tokyo",
		name: "University of Tokyo",
		country: "Japan",
		flag: "🇯🇵",
		city: "Tokyo",
		rank: 18,
		description:
			"Japan's most prestigious university, renowned for engineering, physics, and literature. Leading innovation in robotics and technology.",
		acceptanceRate: "7%",
		intlStudents: "11%",
		scholarships: [
			{
				name: "MEXT Scholarship",
				description: "Japanese government for intl researchers",
				amount: "Full tuition + ¥143,000/mo",
			},
			{
				name: "Todai Fellowship",
				description: "For outstanding graduate students globally",
				amount: "Full tuition + ¥200,000/mo",
			},
			{
				name: "ADB-Japan Scholarship",
				description: "For developing country students (Asia)",
				amount: "Full tuition + living",
			},
		],
		logoLetter: "東",
		gradient: "from-[#4B6E91] to-[#2E4A6A]",
	},
	{
		id: "melbourne",
		name: "University of Melbourne",
		country: "Australia",
		flag: "🇦🇺",
		city: "Melbourne, VIC",
		rank: 19,
		description:
			"Australia's second-ranked university, known for its comprehensive curriculum, medical research, and vibrant campus life.",
		acceptanceRate: "40%",
		intlStudents: "45%",
		scholarships: [
			{
				name: "Melbourne International Scholarship",
				description: "Merit-based for undergraduates",
				amount: "AUD $20,000/yr",
			},
			{
				name: "Melbourne Research Scholarship",
				description: "For graduate researchers worldwide",
				amount: "Full tuition + AUD $37,000",
			},
			{
				name: "Destination Australia Program",
				description: "Support for regional campus study",
				amount: "AUD $15,000/yr",
			},
		],
		logoLetter: "M",
		gradient: "from-[#004B87] to-[#00315C]",
	},
	{
		id: "ubc",
		name: "University of British Columbia",
		country: "Canada",
		flag: "🇨🇦",
		city: "Vancouver, BC",
		rank: 21,
		description:
			"Top Canadian university with stunning mountain and ocean views. Strong in forestry, sustainability, and biotechnology.",
		acceptanceRate: "52%",
		intlStudents: "32%",
		scholarships: [
			{
				name: "UBC International Leader Award",
				description: "For exemplary international students",
				amount: "CAD $30,000",
			},
			{
				name: "Donald A. Wehrung Scholarship",
				description: "For students from war-torn countries",
				amount: "Full tuition + living",
			},
			{
				name: "UBC Faculty of Science Award",
				description: "STEM undergraduate scholarships",
				amount: "CAD $15,000/yr",
			},
		],
		logoLetter: "U",
		gradient: "from-[#002145] to-[#00142D]",
	},
	{
		id: "kth",
		name: "KTH Royal Institute of Technology",
		country: "Sweden",
		flag: "🇸🇪",
		city: "Stockholm",
		rank: 22,
		description:
			"Sweden's largest and most respected technical university. Leader in sustainable engineering, ICT, and renewable energy research.",
		acceptanceRate: "25%",
		intlStudents: "20%",
		scholarships: [
			{
				name: "KTH Scholarship",
				description: "Merit-based for master's programs",
				amount: "Full tuition",
			},
			{
				name: "Swedish Institute Scholarship",
				description: "For global professionals studying in Sweden",
				amount: "Full tuition + SEK 11,000/mo",
			},
			{
				name: "EIT Digital Master School",
				description: "EU funding for ICT master's students",
				amount: "€15,000/yr",
			},
		],
		logoLetter: "K",
		gradient: "from-[#195E8C] to-[#0F3D5E]",
	},
	{
		id: "delft",
		name: "Delft University of Technology",
		country: "Netherlands",
		flag: "🇳🇱",
		city: "Delft",
		rank: 23,
		description:
			"Netherlands' premier engineering university. Known for aerospace engineering, water management, and sustainable design innovation.",
		acceptanceRate: "12%",
		intlStudents: "30%",
		scholarships: [
			{
				name: "TU Delft Excellence Scholarship",
				description: "For outstanding master's applicants",
				amount: "€30,000",
			},
			{
				name: "Justus & Louise van Effen Grant",
				description: "Merit scholarships for top intl students",
				amount: "Full tuition + €12,000",
			},
			{
				name: "Netherlands Government Scholarship",
				description: "Orange Tulip for developing countries",
				amount: "€25,000/yr",
			},
		],
		logoLetter: "D",
		gradient: "from-[#00A6D6] to-[#007599]",
	},
];

export const countries = [
	...new Set(universities.map((u) => u.country)),
].sort();
