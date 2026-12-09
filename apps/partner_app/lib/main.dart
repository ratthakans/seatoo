import 'package:flutter/services.dart' show SystemUiOverlayStyle;
import 'package:material_ui/material_ui.dart';

import 'app_state.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'screens/waiting_screen.dart';
import 'ui.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final state = AppState()..restore();
  runApp(SeatooPartnerApp(state: state));
}

class SeatooPartnerApp extends StatelessWidget {
  const SeatooPartnerApp({super.key, required this.state});
  final AppState state;

  @override
  Widget build(BuildContext context) => AppScope(
    state: state,
    child: MaterialApp(
      title: 'SEATOO Partner',
      debugShowCheckedModeBanner: false,
      scaffoldMessengerKey: seaMessenger,
      navigatorObservers: [ClearSnacksOnNavigate()],
      // Tap anywhere outside a field to close the keyboard (number pads have no Done key).
      builder: (context, child) => GestureDetector(
        behavior: HitTestBehavior.translucent,
        onTap: () => FocusManager.instance.primaryFocus?.unfocus(),
        child: child,
      ),
      theme: seatooTheme(),
      home: const _Root(),
    ),
  );
}

class _Root extends StatelessWidget {
  const _Root();

  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    if (app.restoring) {
      // Light background, no app bar → dark status-bar icons.
      return const AnnotatedRegion<SystemUiOverlayStyle>(
        value: SystemUiOverlayStyle.dark,
        child: Scaffold(body: Center(child: CircularProgressIndicator())),
      );
    }
    if (app.user != null) return HomeScreen(user: app.user!);
    if (app.waitingForSignal) return const WaitingForSignalScreen();
    return const LoginScreen();
  }
}
