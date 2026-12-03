import 'package:intl/date_symbol_data_local.dart';
import 'package:material_ui/material_ui.dart';

import 'app_state.dart';
import 'screens/home_screen.dart';
import 'ui.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting('th');
  await initializeDateFormatting('en');
  final state = AppState()..restore();
  runApp(SeatooApp(state: state));
}

class SeatooApp extends StatelessWidget {
  const SeatooApp({super.key, required this.state});
  final AppState state;

  @override
  Widget build(BuildContext context) => AppScope(
    state: state,
    child: MaterialApp(
      title: 'SEATOO',
      debugShowCheckedModeBanner: false,
      scaffoldMessengerKey: seaMessenger,
      navigatorObservers: [ClearSnacksOnNavigate()],
      // Tap anywhere outside a field to close the keyboard (number pads have no Done key).
      builder: (context, child) => GestureDetector(
        behavior: HitTestBehavior.translucent,
        onTap: () => FocusManager.instance.primaryFocus?.unfocus(),
        child: child,
      ),
      theme: seaTheme(),
      home: const _Root(),
    ),
  );
}

class _Root extends StatelessWidget {
  const _Root();
  @override
  Widget build(BuildContext context) {
    final app = AppScope.of(context);
    if (!app.ready) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    return const HomeScreen();
  }
}
