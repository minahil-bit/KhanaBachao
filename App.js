import React, { useEffect, useMemo, useState } from "react";
import {
  Image,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { api, demoCredentials } from "./api";

const green = "#16821f";
const greenDark = "#075f14";
const greenSoft = "#eaf7e8";
const border = "#dfe8dc";
const ink = "#101510";
const muted = "#66736a";
const danger = "#e53935";
const orange = "#ff8a34";
const blue = "#1c8fb3";

const headerIcons = {
  Bell: "notifications-outline",
  Share: "share-social-outline",
  Help: "headset-outline",
  Menu: "ellipsis-vertical",
  View: "eye-outline"
};

const formIcons = {
  v: "chevron-down",
  Cal: "calendar-outline",
  Pin: "location-outline"
};

const detailIcons = {
  User: "person-outline",
  Pin: "location-outline",
  Clock: "time-outline",
  Safe: "shield-checkmark-outline",
  Note: "document-text-outline"
};

const tabIcons = {
  Home: "home",
  Donations: "bag-handle-outline",
  Impact: "leaf-outline",
  Profile: "person-circle-outline",
  Deliveries: "bicycle-outline",
  Tasks: "checkbox-outline",
  History: "time-outline"
};

const foodImages = {
  biryani:
    "https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?auto=format&fit=crop&w=600&q=80",
  curry:
    "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&q=80",
  rice:
    "https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=600&q=80"
};

const screenOrder = [
  "splash",
  "onboarding",
  "roles",
  "login",
  "donor",
  "create",
  "ngo",
  "details",
  "volunteer",
  "tracking",
  "impact",
  "profile",
  "success"
];

const tabs = {
  donor: ["Home", "Donations", "Impact", "Profile"],
  ngo: ["Home", "Donations", "Deliveries", "Profile"],
  volunteer: ["Home", "Tasks", "History", "Profile"]
};

const donations = [
  {
    title: "Biryani",
    feeds: "Feeds 120 people",
    distance: "1.2 km away",
    safe: "Safe in 2h 30m",
    status: "Delivered",
    image: foodImages.biryani
  },
  {
    title: "Mix Veg & Rice",
    feeds: "Feeds 80 people",
    distance: "2.3 km away",
    safe: "Safe in 1h 45m",
    status: "Picked Up",
    image: foodImages.curry
  },
  {
    title: "Chicken Pulao",
    feeds: "Feeds 60 people",
    distance: "3.1 km away",
    safe: "Safe in 3h 10m",
    status: "Accepted",
    image: foodImages.rice
  }
];

const roleHome = {
  donor: "donor",
  ngo: "ngo",
  volunteer: "volunteer"
};

function titleCaseStatus(status) {
  const labels = {
    posted: "Available",
    accepted: "Accepted",
    picked_up: "Picked Up",
    delivered: "Delivered",
    cancelled: "Cancelled"
  };

  return labels[status] || status;
}

function humanize(value) {
  return String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function normalizePhone(phone) {
  const cleaned = String(phone || "").replace(/[^\d+]/g, "");

  if (cleaned.startsWith("+")) return cleaned;
  if (cleaned.startsWith("92")) return `+${cleaned}`;
  if (cleaned.startsWith("0")) return `+92${cleaned.slice(1)}`;
  return `+92${cleaned}`;
}

function safeUntilLabel(value) {
  if (!value) return "Safe today";

  const safeDate = new Date(value);
  const diffMs = safeDate.getTime() - Date.now();

  if (Number.isNaN(safeDate.getTime())) return "Safe today";
  if (diffMs <= 0) return "Expires soon";

  const totalMinutes = Math.round(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) return `Safe in ${minutes}m`;
  return `Safe in ${hours}h ${minutes}m`;
}

function imageForFood(foodType) {
  const text = String(foodType || "").toLowerCase();
  if (text.includes("chicken") || text.includes("karahi")) return foodImages.curry;
  if (text.includes("rice")) return foodImages.rice;
  return foodImages.biryani;
}

function toDonationItem(donation) {
  if (!donation?.id && !donation?._id) return donation;

  return {
    id: donation.id || donation._id,
    title: donation.foodType,
    feeds: `Feeds ${donation.quantity} people`,
    distance: "1.2 km away",
    safe: safeUntilLabel(donation.safeUntil),
    status: titleCaseStatus(donation.status),
    image: donation.photos?.[0] || imageForFood(donation.foodType),
    raw: donation
  };
}

function initials(name) {
  return String(name || "User")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function App() {
  const [screen, setScreen] = useState("splash");
  const [auth, setAuth] = useState(null);
  const [apiDonations, setApiDonations] = useState([]);
  const [tasksData, setTasksData] = useState([]);
  const [impactData, setImpactData] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const currentIndex = screenOrder.indexOf(screen);
  const donationItems = useMemo(
    () => (apiDonations.length ? apiDonations.map(toDonationItem) : donations),
    [apiDonations]
  );
  const currentDonation = selectedDonation || donationItems[0];
  const currentTask = selectedTask || tasksData[0];

  const next = () => {
    const nextIndex = currentIndex >= 0 ? currentIndex + 1 : 1;
    setScreen(screenOrder[Math.min(nextIndex, screenOrder.length - 1)]);
  };

  async function loadPublicData() {
    try {
      const [donationResponse, impactResponse] = await Promise.all([
        api.getDonations(),
        api.getImpact()
      ]);
      setApiDonations(donationResponse.donations || []);
      setImpactData(impactResponse.impact || null);
      setNotice("");
    } catch (error) {
      setNotice("Backend offline. Showing local preview data.");
    }
  }

  async function loadPrivateData(token) {
    if (!token) return;

    try {
      const [profileResponse, taskResponse] = await Promise.all([
        api.getProfile(token),
        api.getTasks(token)
      ]);
      setProfileData(profileResponse);
      setTasksData(taskResponse.tasks || []);
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function loginWithRole(role, targetScreen = roleHome[role]) {
    setIsBusy(true);
    try {
      const session = await api.login(demoCredentials[role]);
      setAuth(session);
      await loadPrivateData(session.token);
      await loadPublicData();
      setScreen(targetScreen);
      return session;
    } catch (error) {
      setNotice(error.message);
      return null;
    } finally {
      setIsBusy(false);
    }
  }

  async function ensureRole(role) {
    if (auth?.user?.role === role) return auth;
    return loginWithRole(role, screen);
  }

  async function handleLogin({ phone, password }) {
    setIsBusy(true);
    try {
      const normalizedPhone = normalizePhone(phone);
      const session = await api.login({ phone: normalizedPhone, password });
      setAuth(session);
      await loadPrivateData(session.token);
      await loadPublicData();
      setScreen(roleHome[session.user.role] || "donor");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setIsBusy(false);
    }
  }

  function handleLogout() {
    setAuth(null);
    setProfileData(null);
    setTasksData([]);
    setSelectedDonation(null);
    setSelectedTask(null);
    setNotice("Logged out successfully.");
    setScreen("login");
  }

  async function handleCreateDonation() {
    setIsBusy(true);
    try {
      const session = await ensureRole("donor");
      if (!session) return;

      const response = await api.createDonation(session.token, {
        foodType: "Biryani",
        quantity: 120,
        cookedTime: new Date().toISOString(),
        safeUntil: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
        pickupAddress: "Bahria Town, Lahore",
        notes: "Fresh and packed properly.",
        photos: [foodImages.biryani],
        lat: 31.4697,
        lng: 74.2728
      });

      await loadPublicData();
      setSelectedDonation(toDonationItem(response.donation));
      setScreen("success");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setIsBusy(false);
    }
  }

  async function handleAcceptDonation(donation) {
    setIsBusy(true);
    try {
      const session = await ensureRole("ngo");
      if (!session || !donation?.id) return;

      const response = await api.acceptDonation(session.token, donation.id, {
        dropoffAddress: "Edhi Shelter Home"
      });

      await loadPublicData();
      await loadPrivateData(session.token);
      setSelectedDonation(toDonationItem(response.donation));
      setSelectedTask(
        response.task
          ? {
              ...response.task,
              id: response.task.id || response.task._id
            }
          : null
      );
      setScreen("tracking");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setIsBusy(false);
    }
  }

  async function handleMarkDelivered() {
    setIsBusy(true);
    try {
      const session = await ensureRole("volunteer");
      if (!session) return;

      const task = currentTask || tasksData[0];
      if (task?.id) {
        await api.markDelivered(session.token, task.id);
      }

      await loadPublicData();
      await loadPrivateData(session.token);
      setScreen("success");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setIsBusy(false);
    }
  }

  function openDonation(donation) {
    setSelectedDonation(donation);
    setScreen("details");
  }

  function openTask(task) {
    setSelectedTask(task);
    setScreen("tracking");
  }

  useEffect(() => {
    loadPublicData();
  }, []);

  const nav = useMemo(
    () => ({
      go: setScreen,
      next,
      loginWithRole
    }),
    [currentIndex, auth]
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.phone}>
        {screen === "splash" && <SplashScreen nav={nav} />}
        {screen === "onboarding" && <OnboardingScreen nav={nav} />}
        {screen === "roles" && <RoleScreen nav={nav} />}
        {screen === "login" && (
          <LoginScreen
            nav={nav}
            onLogin={handleLogin}
            onDemoLogin={loginWithRole}
            isBusy={isBusy}
            notice={notice}
          />
        )}
        {screen === "donor" && (
          <DonorDashboard
            nav={nav}
            donations={donationItems}
            impact={impactData}
            profile={profileData}
            onSelectDonation={openDonation}
            notice={notice}
          />
        )}
        {screen === "create" && (
          <CreateDonation
            nav={nav}
            onSubmit={handleCreateDonation}
            isBusy={isBusy}
            notice={notice}
          />
        )}
        {screen === "ngo" && (
          <NgoDashboard
            nav={nav}
            donations={donationItems}
            onSelectDonation={openDonation}
            notice={notice}
          />
        )}
        {screen === "details" && (
          <DonationDetails
            nav={nav}
            donation={currentDonation}
            onAccept={handleAcceptDonation}
            isBusy={isBusy}
            notice={notice}
          />
        )}
        {screen === "volunteer" && (
          <VolunteerDashboard
            nav={nav}
            tasks={tasksData}
            donations={donationItems}
            onSelectTask={openTask}
            notice={notice}
          />
        )}
        {screen === "tracking" && (
          <TrackingScreen
            nav={nav}
            task={currentTask}
            donation={currentDonation}
            onDelivered={handleMarkDelivered}
            isBusy={isBusy}
            notice={notice}
          />
        )}
        {screen === "impact" && <ImpactDashboard nav={nav} impact={impactData} />}
        {screen === "profile" && (
          <ProfileScreen
            nav={nav}
            profile={profileData}
            auth={auth}
            onLogout={handleLogout}
          />
        )}
        {screen === "success" && <SuccessScreen nav={nav} />}
      </View>
    </SafeAreaView>
  );
}

function Screen({ children, footer, padded = true, tone = "white" }) {
  return (
    <View
      style={[
        styles.screen,
        tone === "green" && styles.greenScreen,
        tone === "success" && styles.successScreen
      ]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollBody, padded && styles.padded]}
      >
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

function AppIcon({
  name,
  color = ink,
  size = 20,
  family = "Ionicons",
  style
}) {
  const IconSet = family === "MaterialCommunityIcons" ? MaterialCommunityIcons : Ionicons;
  return <IconSet name={name} color={color} size={size} style={style} />;
}

function Header({ title, right, back, nav, light = false }) {
  const rightIcon = right ? headerIcons[right] || right : null;

  return (
    <View style={styles.header}>
      <TouchableOpacity
        style={styles.headerIcon}
        onPress={() => (back ? nav.go(back) : undefined)}
        activeOpacity={0.75}
      >
        {back ? (
          <AppIcon
            name="chevron-back"
            color={light ? "#fff" : ink}
            size={23}
          />
        ) : null}
      </TouchableOpacity>
      <Text style={[styles.headerTitle, light && styles.lightText]}>{title}</Text>
      <View style={styles.headerIcon}>
        {rightIcon ? (
          <AppIcon
            name={rightIcon}
            color={light ? "#fff" : ink}
            size={21}
            style={styles.headerIconRight}
          />
        ) : null}
      </View>
    </View>
  );
}

function PrimaryButton({ children, onPress, ghost = false, style }) {
  return (
    <TouchableOpacity
      activeOpacity={0.86}
      onPress={onPress}
      style={[styles.button, ghost && styles.ghostButton, style]}
    >
      <Text style={[styles.buttonText, ghost && styles.ghostButtonText]}>
        {children}
      </Text>
    </TouchableOpacity>
  );
}

function Notice({ text }) {
  if (!text) return null;

  return (
    <View style={styles.notice}>
      <Text style={styles.noticeText}>{text}</Text>
    </View>
  );
}

function SplashScreen({ nav }) {
  return (
    <Screen>
      <View style={styles.splashWrap}>
        <LogoMark large />
        <Text style={styles.logoTitle}>Khana{"\n"}Bachao</Text>
        <Text style={styles.logoSub}>Food saved is life saved.</Text>
        <CommunityIllustration />
        <TouchableOpacity style={styles.dots} onPress={nav.next} activeOpacity={0.7}>
          {[0, 1, 2, 3].map((item) => (
            <View key={item} style={[styles.dot, item === 0 && styles.dotActive]} />
          ))}
        </TouchableOpacity>
      </View>
    </Screen>
  );
}

function OnboardingScreen({ nav }) {
  return (
    <Screen>
      <TouchableOpacity style={styles.skip} onPress={() => nav.go("roles")}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>
      <Text style={styles.heroTitle}>Food wasted by many, hunger for so many.</Text>
      <Text style={styles.bodyText}>
        Let's build a community where no good food ever goes to waste.
      </Text>
      <MealShareIllustration />
      <View style={styles.onboardFooter}>
        <View style={styles.dotsInline}>
          <View style={[styles.dot, styles.dotActive]} />
          <View style={styles.dot} />
          <View style={styles.dot} />
        </View>
        <PrimaryButton style={styles.nextButton} onPress={nav.next}>
          Next
        </PrimaryButton>
      </View>
    </Screen>
  );
}

function RoleScreen({ nav }) {
  const roles = [
    {
      title: "Donate Food",
      text: "I want to donate extra food",
      role: "donor",
      screen: "donor",
      render: <FoodBox />
    },
    {
      title: "I am an NGO",
      text: "I want to receive and distribute food",
      role: "ngo",
      screen: "ngo",
      render: <NgoIcon />
    },
    {
      title: "I want to Volunteer",
      text: "I want to help in delivery",
      role: "volunteer",
      screen: "volunteer",
      render: <VolunteerIcon />
    }
  ];

  return (
    <Screen>
      <Text style={styles.heroTitle}>How would you like to help?</Text>
      <Text style={styles.bodyText}>Choose your role to get started</Text>
      <View style={styles.roleStack}>
        {roles.map((role) => (
          <TouchableOpacity
            key={role.title}
            activeOpacity={0.85}
            style={styles.roleCard}
            onPress={() => nav.loginWithRole(role.role, role.screen)}
          >
            <View style={styles.roleIcon}>{role.render}</View>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>{role.title}</Text>
              <Text style={styles.cardSub}>{role.text}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </Screen>
  );
}

function LoginScreen({ onLogin, onDemoLogin, isBusy, notice }) {
  const [phone, setPhone] = useState("3001111111");
  const [password, setPassword] = useState("password123");

  return (
    <Screen>
      <Text style={styles.heroTitle}>Welcome Back!</Text>
      <Text style={styles.bodyText}>Login to continue</Text>
      <FoodBox large />
      <Notice text={notice} />
      <View style={styles.form}>
        <View style={styles.inputRow}>
          <Text style={styles.prefix}>+92</Text>
          <TextInput
            placeholder="Phone Number"
            placeholderTextColor="#9aa39c"
            style={styles.input}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
        </View>
        <View style={styles.inputRow}>
          <TextInput
            placeholder="Password"
            placeholderTextColor="#9aa39c"
            style={styles.input}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <AppIcon name="eye-outline" color={muted} size={18} />
        </View>
      </View>
      <TouchableOpacity style={styles.forgot}>
        <Text style={styles.greenLink}>Forgot Password?</Text>
      </TouchableOpacity>
      <PrimaryButton onPress={() => onLogin({ phone, password })}>
        {isBusy ? "Logging in..." : "Login"}
      </PrimaryButton>
      <Text style={styles.orText}>or</Text>
      <TouchableOpacity style={styles.googleButton}>
        <Text style={styles.googleG}>G</Text>
        <Text style={styles.googleText}>Continue with Google</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.signup}>
        <Text style={styles.cardSub}>
          Don't have an account? <Text style={styles.greenLink}>Sign up</Text>
        </Text>
      </TouchableOpacity>
      <View style={styles.demoLoginPanel}>
        <Text style={styles.demoTitle}>Demo accounts</Text>
        <View style={styles.demoButtons}>
          <TouchableOpacity
            style={styles.demoButton}
            onPress={() => onDemoLogin("donor", "donor")}
          >
            <Text style={styles.demoButtonText}>Donor</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.demoButton}
            onPress={() => onDemoLogin("ngo", "ngo")}
          >
            <Text style={styles.demoButtonText}>NGO</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.demoButton}
            onPress={() => onDemoLogin("volunteer", "volunteer")}
          >
            <Text style={styles.demoButtonText}>Volunteer</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Screen>
  );
}

function DonorDashboard({ nav, donations: dashboardDonations, impact, profile, onSelectDonation, notice }) {
  const mealsRescued = impact?.mealsSaved || 520;
  const name = profile?.user?.name?.split(" ")[0] || "Ahmed";

  return (
    <Screen
      padded={false}
      tone="green"
      footer={<BottomTabs active="Home" tabs={tabs.donor} nav={nav} />}
    >
      <View style={styles.donorTop}>
        <View style={styles.topRow}>
          <Text style={styles.greeting}>Good Evening,{"\n"}{name}!</Text>
          <TouchableOpacity
            style={styles.lightIconButton}
            onPress={() => nav.go("profile")}
            activeOpacity={0.8}
          >
            <AppIcon name="notifications-outline" color="#fff" size={22} />
          </TouchableOpacity>
        </View>
        <View style={styles.impactHero}>
          <View>
            <Text style={styles.greenLabel}>Impact This Week</Text>
            <Text style={styles.bigMetric}>{mealsRescued}</Text>
            <Text style={styles.cardSub}>Meals Rescued</Text>
          </View>
          <PlateIllustration />
        </View>
      </View>
      <View style={styles.whitePanel}>
        <Notice text={notice} />
        <PrimaryButton onPress={() => nav.go("create")}>Donate Food</PrimaryButton>
        <PrimaryButton ghost onPress={() => nav.go("ngo")}>
          My Donations
        </PrimaryButton>
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Recent Donations</Text>
          <Text style={styles.greenLink}>See All</Text>
        </View>
        {dashboardDonations.map((item) => (
          <DonationMini
            key={item.id || item.title}
            item={item}
            onPress={() => onSelectDonation(item)}
          />
        ))}
      </View>
    </Screen>
  );
}

function CreateDonation({ nav, onSubmit, isBusy, notice }) {
  return (
    <Screen>
      <Header title="Create Donation" back="donor" nav={nav} />
      <Notice text={notice} />
      <Label label="Food Type" />
      <SelectBox value="Biryani" />
      <Label label="Quantity" />
      <View style={styles.quantity}>
        <Text style={styles.quantityButton}>-</Text>
        <View style={styles.quantityNumber}>
          <Text style={styles.bold}>120</Text>
          <Text style={styles.cardSub}>Feeds approximately 120 people</Text>
        </View>
        <Text style={styles.quantityButton}>+</Text>
      </View>
      <Label label="Cooked Time" />
      <SelectBox value="Today, 04:00 PM" icon="Cal" />
      <Label label="Safe Until" />
      <SelectBox value="Today, 10:00 PM" icon="Cal" />
      <Label label="Pickup Address" />
      <SelectBox value="Bahria Town, Lahore" icon="Pin" />
      <Label label="Add Photos" />
      <View style={styles.photoRow}>
        <Image source={{ uri: foodImages.biryani }} style={styles.photoThumb} />
        <TouchableOpacity style={styles.photoAdd}>
          <AppIcon name="add" color={ink} size={28} />
        </TouchableOpacity>
      </View>
      <Label label="Notes (Optional)" />
      <TextInput
        placeholder="Fresh and packed properly."
        placeholderTextColor="#6d756e"
        style={styles.notes}
      />
      <PrimaryButton style={styles.formButton} onPress={onSubmit}>
        {isBusy ? "Posting..." : "Post Donation"}
      </PrimaryButton>
    </Screen>
  );
}

function NgoDashboard({ nav, donations: nearbyDonations, onSelectDonation, notice }) {
  return (
    <Screen footer={<BottomTabs active="Home" tabs={tabs.ngo} nav={nav} />}>
      <Header title="Nearby Donations" right="Bell" nav={nav} />
      <Notice text={notice} />
      <View style={styles.searchBar}>
        <AppIcon name="search" color={muted} size={18} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search donations..."
          placeholderTextColor="#8b948c"
        />
        <TouchableOpacity style={styles.filterButton}>
          <AppIcon name="options-outline" color={ink} size={19} />
        </TouchableOpacity>
      </View>
      {nearbyDonations.map((item) => (
        <DonationCard
          key={item.id || item.title}
          item={item}
          onPress={() => onSelectDonation(item)}
        />
      ))}
    </Screen>
  );
}

function DonationDetails({ nav, donation, onAccept, isBusy, notice }) {
  const raw = donation?.raw || {};
  const donorName = raw.donor?.name || "Royal Garden Hall";
  const pickupAddress = raw.pickupAddress || "Bahria Town, Lahore";
  const cookedTime = raw.cookedTime
    ? new Date(raw.cookedTime).toLocaleString()
    : "Today, 04:00 PM";
  const safeUntil = raw.safeUntil
    ? new Date(raw.safeUntil).toLocaleString()
    : "Today, 10:00 PM";

  return (
    <Screen>
      <Header title="Donation Details" back="ngo" right="Share" nav={nav} />
      <Notice text={notice} />
      <View style={styles.detailImageWrap}>
        <Image
          source={{ uri: donation?.image || foodImages.biryani }}
          style={styles.detailImage}
        />
        <View style={styles.imageBadge}>
          <Text style={styles.imageBadgeText}>1/3</Text>
        </View>
      </View>
      <Text style={styles.detailTitle}>{donation?.title || "Biryani"}</Text>
      <Text style={styles.bodyText}>{donation?.feeds || "Feeds 120 people"}</Text>
      <View style={styles.detailList}>
        <DetailRow icon="User" label="Donor Name" value={donorName} />
        <DetailRow icon="Pin" label="Pickup Address" value={pickupAddress} />
        <DetailRow icon="Clock" label="Cooked Time" value={cookedTime} />
        <DetailRow icon="Safe" label="Safe Until" value={safeUntil} />
        <DetailRow
          icon="Note"
          label="Notes"
          value={raw.notes || "Food is fresh and properly packed."}
        />
      </View>
      <View style={styles.actionRow}>
        <PrimaryButton ghost style={styles.halfButton} onPress={() => nav.go("profile")}>
          Contact Donor
        </PrimaryButton>
        <PrimaryButton style={styles.halfButton} onPress={() => onAccept(donation)}>
          {isBusy ? "Accepting..." : "Accept Donation"}
        </PrimaryButton>
      </View>
    </Screen>
  );
}

function VolunteerDashboard({ nav, tasks, donations: donationList, onSelectTask, notice }) {
  const current = tasks[0];
  const currentDonation = donationList.find(
    (item) => String(item.id) === String(current?.donation)
  );
  const taskTitle = currentDonation?.title || "Biryani";

  return (
    <Screen footer={<BottomTabs active="Tasks" tabs={tabs.volunteer} nav={nav} />}>
      <Header title="My Tasks" right="Bell" nav={nav} />
      <Notice text={notice} />
      <View style={styles.segment}>
        {["All", "Accepted", "Completed"].map((item, index) => (
          <TouchableOpacity
            key={item}
            style={[styles.segmentButton, index === 0 && styles.segmentActive]}
          >
            <Text
              style={[styles.segmentText, index === 0 && styles.segmentTextActive]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.sectionTitle}>Current Task</Text>
      <TouchableOpacity
        activeOpacity={0.85}
        style={styles.currentTask}
        onPress={() => onSelectTask(current)}
      >
        <View>
          <Text style={styles.currentTitle}>Pickup {taskTitle}</Text>
          <Text style={styles.currentSub}>
            From: {current?.pickupAddress || "Royal Garden Hall"}
          </Text>
          <Text style={styles.currentSub}>
            To: {current?.dropoffAddress || "Edhi Shelter Home"}
          </Text>
        </View>
        <View style={styles.kmPill}>
          <Text style={styles.kmText}>1.2 km</Text>
        </View>
        <View style={styles.taskActions}>
          <View style={styles.acceptedPill}>
            <Text style={styles.acceptedText}>Accepted</Text>
          </View>
          <TouchableOpacity style={styles.viewDetails}>
            <Text style={styles.viewDetailsText}>View Details</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
      <Text style={styles.sectionTitle}>Upcoming Tasks</Text>
      <View style={styles.upcomingCard}>
        <Text style={styles.cardTitle}>
          {tasks[1]?.donation?.foodType || "Mix Veg & Rice"}
        </Text>
        <Text style={styles.cardSub}>From: {tasks[1]?.pickupAddress || "Food Court"}</Text>
        <Text style={styles.cardSub}>To: {tasks[1]?.dropoffAddress || "Madina Home"}</Text>
        <View style={styles.smallStatus}>
          <Text style={styles.smallStatusText}>Scheduled</Text>
        </View>
      </View>
    </Screen>
  );
}

function TrackingScreen({ nav, task, donation, onDelivered, isBusy, notice }) {
  const status = titleCaseStatus(task?.status || donation?.raw?.status || "picked_up");
  const title = status === "Available" ? "Accepted" : status;
  const pickupAddress = task?.pickupAddress || donation?.raw?.pickupAddress || "Royal Garden Hall";
  const dropoffAddress = task?.dropoffAddress || "Edhi Shelter Home";

  return (
    <Screen>
      <Header title="Task Tracking" back="volunteer" right="Help" nav={nav} />
      <Notice text={notice} />
      <Text style={styles.cardSub}>Status</Text>
      <Text style={styles.statusTitle}>{title}</Text>
      <View style={styles.progress}>
        <View style={styles.progressLine} />
        <View style={[styles.progressDot, styles.progressDone, { left: 0 }]} />
        <View style={[styles.progressDot, styles.progressDone, { left: "47%" }]} />
        <View style={[styles.progressDot, { right: 0 }]} />
      </View>
      <View style={styles.progressLabels}>
        <Text style={styles.progressLabel}>Accepted</Text>
        <Text style={styles.progressLabel}>Picked Up</Text>
        <Text style={styles.progressLabel}>Delivered</Text>
      </View>
      <View style={styles.mapCard}>
        <View style={styles.mapRoadA} />
        <View style={styles.mapRoadB} />
        <View style={styles.routeA} />
        <View style={styles.routeB} />
        <View style={styles.pickPin} />
        <View style={styles.dropPin} />
      </View>
      <View style={styles.timelineCard}>
        <TimelineItem
          title="Pickup"
          place={pickupAddress}
          time={task?.pickupTime || "04:15 PM"}
          active
        />
        <TimelineItem
          title="Drop Off"
          place={dropoffAddress}
          time={task?.dropoffTime || "04:45 PM"}
        />
      </View>
      <PrimaryButton onPress={onDelivered}>
        {isBusy ? "Updating..." : "Mark as Delivered"}
      </PrimaryButton>
    </Screen>
  );
}

function ImpactDashboard({ nav, impact }) {
  const weekly = impact?.weeklySeries?.length ? impact.weeklySeries : null;
  const maxMeals = weekly
    ? Math.max(...weekly.map((item) => item.meals), 1)
    : 140;

  return (
    <Screen footer={<BottomTabs active="Impact" tabs={tabs.donor} nav={nav} />}>
      <Header title="Our Impact" back="donor" right="Bell" nav={nav} />
      <TouchableOpacity style={styles.weekSelect}>
        <Text style={styles.bold}>This Week v</Text>
      </TouchableOpacity>
      <View style={styles.metricGrid}>
        <MetricCard
          title="Meals Saved"
          value={impact?.mealsSaved?.toLocaleString() || "12,450"}
          color={green}
          bg="#effbed"
          icon="restaurant-outline"
        />
        <MetricCard
          title="Food Rescued"
          value={
            impact?.foodRescuedKg
              ? `${(impact.foodRescuedKg / 1000).toFixed(1)} Tons`
              : "1.8 Tons"
          }
          color={orange}
          bg="#fff4eb"
          icon="gift-outline"
        />
        <MetricCard
          title="NGOs Helped"
          value={String(impact?.ngosHelped || 34)}
          color="#4e59d9"
          bg="#f1f1ff"
          icon="people-outline"
        />
        <MetricCard
          title="CO2 Prevented"
          value={`${impact?.co2PreventedKg || 540} kg`}
          color={blue}
          bg="#eaf9fb"
          icon="leaf-outline"
        />
      </View>
      <Text style={styles.sectionTitle}>Impact Over Time</Text>
      <View style={styles.chartCard}>
        {(weekly || [28, 52, 72, 62, 110, 92, 140]).map((item, index) => {
          const height = weekly ? Math.max(22, (item.meals / maxMeals) * 140) : item;

          return (
            <View key={weekly ? item.day : index} style={styles.chartColumn}>
              <View style={[styles.chartBar, { height }]} />
              <Text style={styles.chartLabel}>
                {weekly
                  ? item.day
                  : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index]}
              </Text>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

function ProfileScreen({ nav, profile, auth, onLogout }) {
  const user = profile?.user || auth?.user || {
    name: "Ahmed Raza",
    role: "donor",
    city: "Lahore",
    verificationStatus: "verified"
  };
  const stats = profile?.stats || {
    donations: 12,
    mealsSaved: 520,
    tasks: 8
  };

  return (
    <Screen footer={<BottomTabs active="Profile" tabs={tabs.donor} nav={nav} />}>
      <Header title="Notifications" back="donor" right="Menu" nav={nav} />
      <View style={styles.profileHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(user.name)}</Text>
        </View>
        <Text style={styles.profileName}>{user.name}</Text>
        <Text style={styles.bodyText}>{humanize(user.role)}</Text>
        <View style={styles.profileLocation}>
          <AppIcon name="location-outline" color={ink} size={14} />
          <Text style={styles.cardSub}>{user.city || "Lahore"}, Pakistan</Text>
        </View>
      </View>
      <View style={styles.statsRow}>
        <ProfileStat value={String(stats.donations)} label="Donations" />
        <ProfileStat value={String(stats.mealsSaved)} label="Meals Saved" />
        <ProfileStat value={String(stats.tasks)} label="Tasks" />
      </View>
      {[
        ["My Activity", ""],
        ["Verification", humanize(user.verificationStatus)],
        ["Help Center", ""],
        ["Settings", ""],
        ["Logout", ""]
      ].map(([label, value]) => (
        <TouchableOpacity
          key={label}
          style={styles.menuItem}
          onPress={label === "Logout" ? onLogout : undefined}
        >
          <Text style={[styles.menuText, label === "Logout" && styles.logoutText]}>
            {label}
          </Text>
          <Text style={value ? styles.verified : styles.menuArrow}>
            {value || ">"}
          </Text>
        </TouchableOpacity>
      ))}
    </Screen>
  );
}

function SuccessScreen({ nav }) {
  return (
    <Screen tone="success">
      <View style={styles.successWrap}>
        <View style={styles.confettiArea}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((item) => (
            <View
              key={item}
              style={[
                styles.confetti,
                {
                  left: `${12 + item * 10}%`,
                  top: `${15 + (item % 3) * 12}%`,
                  backgroundColor: [green, orange, danger, blue][item % 4],
                  transform: [{ rotate: `${item * 22}deg` }]
                }
              ]}
            />
          ))}
          <View style={styles.checkCircle}>
            <AppIcon name="checkmark" color="#fff" size={72} />
          </View>
        </View>
        <Text style={styles.thanks}>Thank You!</Text>
        <Text style={styles.successTitle}>Your donation can feed{"\n"}120 people tonight.</Text>
        <Text style={styles.bodyText}>You just made a difference.</Text>
      </View>
      <PrimaryButton onPress={() => nav.go("donor")}>Back to Home</PrimaryButton>
      <PrimaryButton ghost style={styles.shareButton} onPress={() => nav.go("impact")}>
        Share Impact
      </PrimaryButton>
    </Screen>
  );
}

function BottomTabs({ active, tabs: items, nav }) {
  const destinations = {
    Home: "donor",
    Donations: "ngo",
    Impact: "impact",
    Profile: "profile",
    Deliveries: "tracking",
    Tasks: "volunteer",
    History: "tracking"
  };

  return (
    <View style={styles.tabs}>
      {items.map((item) => (
        <TouchableOpacity
          key={item}
          style={styles.tab}
          onPress={() => nav.go(destinations[item] || "donor")}
        >
          <AppIcon
            name={tabIcons[item] || "ellipse-outline"}
            color={active === item ? green : ink}
            size={20}
            style={styles.tabIcon}
          />
          <Text style={[styles.tabText, active === item && styles.tabTextActive]}>
            {item}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function DonationMini({ item, onPress }) {
  const color =
    item.status === "Picked Up" ? danger : item.status === "Accepted" ? blue : green;

  return (
    <TouchableOpacity style={styles.miniCard} onPress={onPress} activeOpacity={0.86}>
      <Image source={{ uri: item.image }} style={styles.miniImage} />
      <View style={styles.flex}>
        <Text style={styles.cardTitle}>{item.title}</Text>
        <Text style={styles.cardSub}>{item.feeds}</Text>
      </View>
      <Text style={[styles.statusText, { color }]}>{item.status}</Text>
    </TouchableOpacity>
  );
}

function DonationCard({ item, onPress }) {
  return (
    <View style={styles.donationCard}>
      <Image source={{ uri: item.image }} style={styles.donationImage} />
      <View style={styles.flex}>
        <Text style={styles.cardTitle}>{item.title}</Text>
        <Text style={styles.cardSub}>{item.feeds}</Text>
        <Text style={styles.cardSub}>{item.distance}</Text>
        <Text style={styles.safeText}>{item.safe}</Text>
      </View>
      <PrimaryButton style={styles.acceptButton} onPress={onPress}>
        Accept
      </PrimaryButton>
    </View>
  );
}

function DetailRow({ icon, label, value }) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <AppIcon name={detailIcons[icon] || icon} color={ink} size={16} />
      </View>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function TimelineItem({ title, place, time, active }) {
  return (
    <View style={styles.timelineItem}>
      <View style={[styles.timelineDot, active && styles.timelineDotActive]} />
      <View style={styles.flex}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSub}>{place}</Text>
      </View>
      <Text style={styles.cardSub}>{time}</Text>
    </View>
  );
}

function MetricCard({ title, value, color, bg, icon }) {
  return (
    <View style={[styles.metricCard, { borderColor: color, backgroundColor: bg }]}>
      <AppIcon name={icon} color={color} size={20} style={styles.metricIcon} />
      <Text style={[styles.metricTitle, { color }]}>{title}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

function ProfileStat({ value, label }) {
  return (
    <View style={styles.profileStat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Label({ label }) {
  return <Text style={styles.label}>{label}</Text>;
}

function SelectBox({ value, icon = "v" }) {
  return (
    <View style={styles.selectBox}>
      <Text style={styles.selectValue}>{value}</Text>
      <AppIcon name={formIcons[icon] || icon} color={ink} size={18} />
    </View>
  );
}

function LogoMark({ large }) {
  return (
    <View style={[styles.logoMark, large && styles.logoMarkLarge]}>
      <View style={styles.logoLeaf} />
      <View style={styles.logoFork} />
      <View style={styles.logoPlate} />
    </View>
  );
}

function FoodBox({ large }) {
  return (
    <View style={[styles.foodBox, large && styles.foodBoxLarge]}>
      <View style={styles.boxBase} />
      <View style={styles.carrot} />
      <View style={styles.lettuce} />
      <View style={styles.tomato} />
    </View>
  );
}

function PlateIllustration() {
  return (
    <View style={styles.plate}>
      <View style={styles.plateBase} />
      <View style={styles.foodDotA} />
      <View style={styles.foodDotB} />
      <View style={styles.foodDotC} />
    </View>
  );
}

function CommunityIllustration() {
  return (
    <View style={styles.community}>
      <View style={styles.land} />
      <Person x={18} y={48} shirt="#6faa3d" />
      <Person x={215} y={42} shirt="#253a30" />
      <Person x={145} y={88} shirt="#8fc34a" small />
      <PlateIllustration />
    </View>
  );
}

function MealShareIllustration() {
  return (
    <View style={styles.mealShare}>
      <View style={styles.blobA} />
      <View style={styles.table} />
      <PlateIllustration />
      <Person x={35} y={78} shirt="#177083" />
      <Person x={135} y={78} shirt="#203b65" />
      <Person x={212} y={82} shirt="#25452c" />
    </View>
  );
}

function Person({ x, y, shirt, small }) {
  return (
    <View
      style={[
        styles.person,
        { left: x, top: y, transform: [{ scale: small ? 0.72 : 1 }] }
      ]}
    >
      <View style={styles.head} />
      <View style={[styles.body, { backgroundColor: shirt }]} />
    </View>
  );
}

function NgoIcon() {
  return (
    <View style={styles.ngoIcon}>
      <View style={styles.ngoRoof} />
      <View style={styles.ngoBody} />
      <View style={styles.ngoDoor} />
    </View>
  );
}

function VolunteerIcon() {
  return (
    <View style={styles.volunteerIcon}>
      <View style={styles.volunteerHead} />
      <View style={styles.volunteerBody} />
      <View style={styles.volunteerHeart} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f3f6f1",
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0
  },
  phone: {
    flex: 1,
    width: "100%",
    maxWidth: 430,
    maxHeight: Platform.OS === "web" ? 932 : undefined,
    backgroundColor: "#fff",
    overflow: "hidden",
    borderRadius: Platform.OS === "web" ? 28 : 0,
    borderWidth: Platform.OS === "web" ? 1 : 0,
    borderColor: "#d3ded0",
    shadowColor: "#183317",
    shadowOpacity: Platform.OS === "web" ? 0.12 : 0,
    shadowRadius: 24
  },
  screen: {
    flex: 1,
    backgroundColor: "#fffdf8"
  },
  greenScreen: {
    backgroundColor: green
  },
  successScreen: {
    backgroundColor: "#f0faec"
  },
  scrollBody: {
    flexGrow: 1,
    paddingBottom: 24
  },
  padded: {
    paddingHorizontal: 22,
    paddingTop: 14
  },
  splashWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  logoMark: {
    width: 68,
    height: 62,
    marginBottom: 12
  },
  logoMarkLarge: {
    width: 92,
    height: 82
  },
  logoLeaf: {
    position: "absolute",
    width: 36,
    height: 52,
    borderRadius: 28,
    backgroundColor: green,
    left: 14,
    top: 8,
    transform: [{ rotate: "-38deg" }]
  },
  logoFork: {
    position: "absolute",
    width: 8,
    height: 58,
    backgroundColor: greenDark,
    right: 10,
    top: 8,
    borderRadius: 6
  },
  logoPlate: {
    position: "absolute",
    width: 54,
    height: 14,
    borderRadius: 18,
    backgroundColor: orange,
    bottom: 8,
    left: 10,
    transform: [{ rotate: "-18deg" }]
  },
  logoTitle: {
    color: green,
    fontSize: 39,
    lineHeight: 39,
    fontWeight: "900",
    textAlign: "center",
    letterSpacing: 0
  },
  logoSub: {
    marginTop: 8,
    color: ink,
    fontSize: 13,
    fontWeight: "700"
  },
  heroTitle: {
    color: ink,
    fontSize: 25,
    lineHeight: 30,
    fontWeight: "900",
    letterSpacing: 0,
    marginTop: 28
  },
  bodyText: {
    color: ink,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6
  },
  skip: {
    alignSelf: "flex-end",
    paddingVertical: 8
  },
  skipText: {
    color: ink,
    fontWeight: "700"
  },
  dots: {
    flexDirection: "row",
    gap: 8,
    marginTop: 22
  },
  dotsInline: {
    flexDirection: "row",
    gap: 8
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#a7cfa5"
  },
  dotActive: {
    backgroundColor: green,
    width: 10,
    height: 10,
    borderRadius: 5
  },
  bottomWide: {
    marginTop: 24,
    width: "100%"
  },
  onboardFooter: {
    marginTop: 26,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  nextButton: {
    width: 104,
    minHeight: 48
  },
  roleStack: {
    marginTop: 28,
    gap: 16
  },
  roleCard: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 96,
    padding: 14,
    borderWidth: 1,
    borderColor: "#cce3c8",
    borderRadius: 8,
    backgroundColor: "#fff",
    shadowColor: "#0b3d10",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2
  },
  roleIcon: {
    width: 74,
    height: 66,
    borderRadius: 8,
    marginRight: 14,
    backgroundColor: greenSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  flex: {
    flex: 1
  },
  cardTitle: {
    color: ink,
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0
  },
  cardSub: {
    color: muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2
  },
  form: {
    marginTop: 16,
    gap: 13
  },
  inputRow: {
    minHeight: 58,
    borderWidth: 1,
    borderColor: border,
    borderRadius: 8,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff"
  },
  prefix: {
    color: ink,
    fontWeight: "800",
    marginRight: 8
  },
  input: {
    flex: 1,
    color: ink,
    fontSize: 14
  },
  mutedTiny: {
    color: muted,
    fontSize: 11
  },
  forgot: {
    alignSelf: "flex-end",
    marginVertical: 14
  },
  greenLink: {
    color: green,
    fontWeight: "800",
    fontSize: 12
  },
  button: {
    minHeight: 54,
    borderRadius: 8,
    backgroundColor: green,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    shadowColor: green,
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 2
  },
  ghostButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: green,
    shadowOpacity: 0
  },
  buttonText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 14
  },
  notice: {
    borderWidth: 1,
    borderColor: "#dbe9d6",
    backgroundColor: "#f4fbf2",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12
  },
  noticeText: {
    color: greenDark,
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17
  },
  ghostButtonText: {
    color: green
  },
  orText: {
    alignSelf: "center",
    color: muted,
    marginVertical: 13,
    fontSize: 12
  },
  googleButton: {
    minHeight: 54,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: border,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 12
  },
  googleG: {
    color: "#4285f4",
    fontSize: 19,
    fontWeight: "900"
  },
  googleText: {
    color: ink,
    fontWeight: "800",
    fontSize: 14
  },
  signup: {
    alignItems: "center",
    marginTop: 24
  },
  demoLoginPanel: {
    marginTop: 24,
    borderWidth: 1,
    borderColor: border,
    borderRadius: 8,
    padding: 12,
    backgroundColor: "#fff"
  },
  demoTitle: {
    color: muted,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 10
  },
  demoButtons: {
    flexDirection: "row",
    gap: 8
  },
  demoButton: {
    flex: 1,
    minHeight: 38,
    borderRadius: 8,
    backgroundColor: greenSoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#cce3c8"
  },
  demoButtonText: {
    color: greenDark,
    fontSize: 12,
    fontWeight: "900"
  },
  donorTop: {
    backgroundColor: green,
    paddingHorizontal: 18,
    paddingTop: 18
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start"
  },
  greeting: {
    color: "#fff",
    fontSize: 22,
    lineHeight: 29,
    fontWeight: "800"
  },
  lightIconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center"
  },
  impactHero: {
    marginTop: 20,
    backgroundColor: "#f8fff4",
    borderRadius: 8,
    padding: 18,
    minHeight: 138,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  greenLabel: {
    color: greenDark,
    fontWeight: "900",
    fontSize: 12
  },
  bigMetric: {
    color: ink,
    fontSize: 33,
    fontWeight: "900",
    marginTop: 18
  },
  whitePanel: {
    flex: 1,
    marginTop: -18,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: "#fff",
    padding: 18,
    gap: 12
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4
  },
  sectionTitle: {
    color: ink,
    fontSize: 14,
    fontWeight: "900",
    marginTop: 18,
    marginBottom: 10
  },
  miniCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: border,
    borderRadius: 8,
    padding: 8,
    backgroundColor: "#fff"
  },
  miniImage: {
    width: 48,
    height: 48,
    borderRadius: 8,
    marginRight: 10
  },
  statusText: {
    fontSize: 11,
    fontWeight: "900"
  },
  tabs: {
    minHeight: 70,
    borderTopWidth: 1,
    borderColor: border,
    backgroundColor: "#fff",
    flexDirection: "row",
    paddingHorizontal: 10,
    paddingBottom: 6,
    paddingTop: 8
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  tabIcon: {
    marginBottom: 4
  },
  tabIconActive: {
    color: green
  },
  tabText: {
    color: ink,
    fontSize: 10,
    fontWeight: "700"
  },
  tabTextActive: {
    color: green,
    fontWeight: "900"
  },
  header: {
    height: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    color: ink,
    fontWeight: "900",
    fontSize: 16
  },
  headerIcon: {
    width: 52,
    height: 42,
    justifyContent: "center"
  },
  headerIconRight: {
    alignSelf: "flex-end"
  },
  lightText: {
    color: "#fff"
  },
  label: {
    color: ink,
    fontWeight: "900",
    fontSize: 12,
    marginTop: 12,
    marginBottom: 7
  },
  selectBox: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12
  },
  selectValue: {
    color: ink,
    fontSize: 13,
    fontWeight: "600"
  },
  quantity: {
    minHeight: 55,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12
  },
  quantityButton: {
    color: ink,
    fontSize: 22,
    fontWeight: "700"
  },
  quantityNumber: {
    alignItems: "center"
  },
  bold: {
    color: ink,
    fontWeight: "900"
  },
  photoRow: {
    flexDirection: "row",
    gap: 12
  },
  photoThumb: {
    width: 72,
    height: 72,
    borderRadius: 8
  },
  photoAdd: {
    width: 72,
    height: 72,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: border,
    alignItems: "center",
    justifyContent: "center"
  },
  notes: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: border,
    borderRadius: 8,
    paddingHorizontal: 12,
    color: ink
  },
  formButton: {
    marginTop: 20
  },
  searchBar: {
    height: 44,
    borderRadius: 22,
    backgroundColor: "#f6f7f5",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    marginBottom: 14
  },
  searchIcon: {
    marginRight: 8
  },
  searchInput: {
    flex: 1,
    color: ink,
    fontSize: 13
  },
  filterButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center"
  },
  donationCard: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: border,
    borderRadius: 8,
    padding: 9,
    marginBottom: 12,
    alignItems: "center"
  },
  donationImage: {
    width: 82,
    height: 82,
    borderRadius: 8,
    marginRight: 12
  },
  safeText: {
    color: green,
    fontSize: 11,
    fontWeight: "800",
    marginTop: 7
  },
  acceptButton: {
    width: 62,
    minHeight: 34,
    paddingHorizontal: 8,
    borderRadius: 7
  },
  detailImageWrap: {
    height: 180,
    borderRadius: 8,
    overflow: "hidden",
    marginTop: 4
  },
  detailImage: {
    width: "100%",
    height: "100%"
  },
  imageBadge: {
    position: "absolute",
    right: 10,
    top: 10,
    backgroundColor: "rgba(0,0,0,0.55)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  imageBadgeText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 11
  },
  detailTitle: {
    color: ink,
    fontSize: 23,
    fontWeight: "900",
    marginTop: 14
  },
  detailList: {
    marginTop: 18,
    gap: 14
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center"
  },
  detailIcon: {
    width: 48,
    alignItems: "flex-start"
  },
  detailLabel: {
    flex: 1,
    color: ink,
    fontSize: 12,
    fontWeight: "700"
  },
  detailValue: {
    flex: 1.35,
    color: ink,
    fontSize: 12,
    fontWeight: "700"
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 32
  },
  halfButton: {
    flex: 1,
    minHeight: 48
  },
  segment: {
    flexDirection: "row",
    backgroundColor: "#f4f6f3",
    borderRadius: 8,
    padding: 4,
    gap: 5
  },
  segmentButton: {
    flex: 1,
    height: 36,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center"
  },
  segmentActive: {
    backgroundColor: green
  },
  segmentText: {
    color: ink,
    fontWeight: "800",
    fontSize: 12
  },
  segmentTextActive: {
    color: "#fff"
  },
  currentTask: {
    backgroundColor: green,
    borderRadius: 8,
    minHeight: 154,
    padding: 16
  },
  currentTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "900"
  },
  currentSub: {
    color: "#fff",
    fontSize: 12,
    lineHeight: 19
  },
  kmPill: {
    position: "absolute",
    right: 14,
    top: 16,
    backgroundColor: "#fff",
    borderRadius: 18,
    paddingVertical: 8,
    paddingHorizontal: 12
  },
  kmText: {
    color: green,
    fontWeight: "900",
    fontSize: 12
  },
  taskActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 18
  },
  acceptedPill: {
    backgroundColor: "#e7f7e4",
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  acceptedText: {
    color: green,
    fontSize: 11,
    fontWeight: "900"
  },
  viewDetails: {
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 28,
    paddingVertical: 12
  },
  viewDetailsText: {
    color: green,
    fontWeight: "900",
    fontSize: 12
  },
  upcomingCard: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: border,
    padding: 16,
    minHeight: 112
  },
  smallStatus: {
    alignSelf: "flex-start",
    marginTop: 10,
    backgroundColor: "#fff7df",
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 5
  },
  smallStatusText: {
    color: "#9a6a00",
    fontSize: 11,
    fontWeight: "800"
  },
  statusTitle: {
    color: green,
    fontSize: 21,
    fontWeight: "900",
    marginBottom: 22
  },
  progress: {
    height: 20,
    marginHorizontal: 12,
    justifyContent: "center"
  },
  progressLine: {
    height: 2,
    backgroundColor: "#aeb7b0"
  },
  progressDot: {
    position: "absolute",
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#9ba39d",
    backgroundColor: "#fff"
  },
  progressDone: {
    backgroundColor: green,
    borderColor: green
  },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 5
  },
  progressLabel: {
    color: ink,
    fontSize: 11,
    fontWeight: "700"
  },
  mapCard: {
    height: 226,
    borderRadius: 8,
    backgroundColor: "#f6f2e9",
    overflow: "hidden",
    marginTop: 28,
    borderWidth: 1,
    borderColor: border
  },
  mapRoadA: {
    position: "absolute",
    width: 3,
    height: 310,
    backgroundColor: "#efc97b",
    left: 235,
    top: -24,
    transform: [{ rotate: "48deg" }]
  },
  mapRoadB: {
    position: "absolute",
    width: 250,
    height: 2,
    backgroundColor: "#d8e3dc",
    left: 0,
    top: 120,
    transform: [{ rotate: "-20deg" }]
  },
  routeA: {
    position: "absolute",
    width: 3,
    height: 98,
    backgroundColor: "#2f6dff",
    left: 128,
    top: 48,
    transform: [{ rotate: "-22deg" }]
  },
  routeB: {
    position: "absolute",
    width: 3,
    height: 80,
    backgroundColor: "#2f6dff",
    left: 90,
    top: 122,
    transform: [{ rotate: "48deg" }]
  },
  pickPin: {
    position: "absolute",
    left: 72,
    top: 125,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#16a67a",
    borderWidth: 4,
    borderColor: "#fff"
  },
  dropPin: {
    position: "absolute",
    right: 30,
    top: 80,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#f04c34",
    borderWidth: 4,
    borderColor: "#fff"
  },
  timelineCard: {
    borderWidth: 1,
    borderColor: border,
    borderRadius: 8,
    padding: 14,
    marginVertical: 14,
    gap: 14
  },
  timelineItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  timelineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#fff",
    borderWidth: 4,
    borderColor: "#b7c0b8"
  },
  timelineDotActive: {
    borderColor: green
  },
  weekSelect: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12
  },
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  metricCard: {
    width: "48%",
    minHeight: 126,
    borderRadius: 8,
    borderWidth: 1,
    padding: 14
  },
  metricIcon: {
    marginBottom: 10
  },
  metricTitle: {
    fontSize: 12,
    fontWeight: "900"
  },
  metricValue: {
    color: ink,
    fontSize: 21,
    fontWeight: "900",
    marginTop: 10
  },
  chartCard: {
    height: 190,
    borderWidth: 1,
    borderColor: border,
    borderRadius: 8,
    padding: 12,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between"
  },
  chartColumn: {
    alignItems: "center",
    justifyContent: "flex-end",
    flex: 1
  },
  chartBar: {
    width: 18,
    backgroundColor: green,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8
  },
  chartLabel: {
    color: muted,
    fontSize: 10,
    marginTop: 8
  },
  profileHeader: {
    alignItems: "center",
    paddingVertical: 12
  },
  profileLocation: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: "#b8d6c4",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10
  },
  avatarText: {
    color: ink,
    fontSize: 26,
    fontWeight: "900"
  },
  profileName: {
    color: ink,
    fontSize: 19,
    fontWeight: "900"
  },
  statsRow: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: border,
    borderRadius: 8,
    marginVertical: 18
  },
  profileStat: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 15
  },
  statValue: {
    color: ink,
    fontSize: 16,
    fontWeight: "900"
  },
  statLabel: {
    color: muted,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 3
  },
  menuItem: {
    minHeight: 48,
    borderBottomWidth: 1,
    borderColor: border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  menuText: {
    color: ink,
    fontSize: 14,
    fontWeight: "700"
  },
  logoutText: {
    color: danger
  },
  menuArrow: {
    color: muted,
    fontWeight: "900"
  },
  verified: {
    color: green,
    fontSize: 12,
    fontWeight: "900"
  },
  successWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  confettiArea: {
    width: "100%",
    height: 220,
    alignItems: "center",
    justifyContent: "center"
  },
  confetti: {
    position: "absolute",
    width: 5,
    height: 20,
    borderRadius: 4
  },
  checkCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: green,
    alignItems: "center",
    justifyContent: "center"
  },
  thanks: {
    color: ink,
    fontSize: 29,
    fontWeight: "900",
    marginTop: 10
  },
  successTitle: {
    color: ink,
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
    lineHeight: 25,
    marginTop: 12
  },
  shareButton: {
    marginTop: 12
  },
  community: {
    width: "100%",
    height: 190,
    marginTop: 30
  },
  land: {
    position: "absolute",
    bottom: 8,
    left: 6,
    right: 6,
    height: 56,
    borderRadius: 40,
    backgroundColor: "#87b83e",
    transform: [{ rotate: "-2deg" }]
  },
  person: {
    position: "absolute",
    width: 45,
    height: 88,
    alignItems: "center"
  },
  head: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#f0b25b",
    marginBottom: -2
  },
  body: {
    width: 34,
    height: 58,
    borderRadius: 17
  },
  mealShare: {
    height: 290,
    marginTop: 36
  },
  blobA: {
    position: "absolute",
    width: 190,
    height: 170,
    borderRadius: 80,
    backgroundColor: "#91b73d",
    right: 8,
    top: 55
  },
  table: {
    position: "absolute",
    left: 48,
    right: 38,
    top: 172,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#c67c2d"
  },
  plate: {
    width: 95,
    height: 72,
    alignItems: "center",
    justifyContent: "center"
  },
  plateBase: {
    width: 78,
    height: 40,
    borderRadius: 30,
    backgroundColor: "#f5dba9",
    borderWidth: 4,
    borderColor: "#fff2c4"
  },
  foodDotA: {
    position: "absolute",
    width: 20,
    height: 12,
    borderRadius: 8,
    backgroundColor: orange,
    top: 27,
    left: 28
  },
  foodDotB: {
    position: "absolute",
    width: 18,
    height: 10,
    borderRadius: 8,
    backgroundColor: green,
    top: 33,
    right: 31
  },
  foodDotC: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: danger,
    top: 22,
    right: 38
  },
  foodBox: {
    width: 58,
    height: 58,
    alignItems: "center",
    justifyContent: "center"
  },
  foodBoxLarge: {
    width: 150,
    height: 140,
    alignSelf: "center",
    marginTop: 20
  },
  boxBase: {
    position: "absolute",
    bottom: 12,
    width: 58,
    height: 38,
    borderRadius: 8,
    backgroundColor: "#c9853a",
    transform: [{ rotate: "-2deg" }]
  },
  carrot: {
    position: "absolute",
    width: 14,
    height: 34,
    borderRadius: 8,
    backgroundColor: orange,
    top: 8,
    left: 18,
    transform: [{ rotate: "-35deg" }]
  },
  lettuce: {
    position: "absolute",
    width: 28,
    height: 20,
    borderRadius: 15,
    backgroundColor: green,
    top: 8,
    right: 9
  },
  tomato: {
    position: "absolute",
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: danger,
    top: 19,
    right: 27
  },
  ngoIcon: {
    width: 54,
    height: 58,
    alignItems: "center",
    justifyContent: "flex-end"
  },
  ngoRoof: {
    width: 44,
    height: 32,
    backgroundColor: green,
    transform: [{ rotate: "45deg" }],
    position: "absolute",
    top: 5,
    borderRadius: 4
  },
  ngoBody: {
    width: 50,
    height: 38,
    backgroundColor: greenDark,
    borderRadius: 5
  },
  ngoDoor: {
    position: "absolute",
    width: 14,
    height: 24,
    bottom: 0,
    backgroundColor: "#fff",
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8
  },
  volunteerIcon: {
    width: 58,
    height: 60,
    alignItems: "center"
  },
  volunteerHead: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#f0b25b"
  },
  volunteerBody: {
    width: 36,
    height: 34,
    borderRadius: 18,
    backgroundColor: green,
    marginTop: 0
  },
  volunteerHeart: {
    position: "absolute",
    width: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: orange,
    right: 5,
    bottom: 3
  }
});
